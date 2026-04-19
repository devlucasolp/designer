import { Router, Request, Response, NextFunction } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import prisma from '../lib/prisma.js';
import { createError } from '../middleware/errorHandler.js';
import { config as appConfig } from '../config.js';

export const settingsRouter = Router();

// Helper to find brand by slug
const getBrandId = async (slug: string) => {
  const brand = await prisma.brand.findUnique({ where: { slug } });
  if (!brand) throw createError(404, 'Brand not found');
  return brand.id;
};

// ── Agent & Branding Config ──

settingsRouter.get('/:slug/config', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brandId = await getBrandId(req.params.slug);
    const config = await prisma.brandConfig.findUnique({ where: { brandId } });

    res.json({ data: config });
  } catch (error) {
    next(error);
  }
});

settingsRouter.put('/:slug/config', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brandId = await getBrandId(req.params.slug);
    const { agentPrompt, primaryFonts, colors, guidelines, logoUrl } = req.body;

    const config = await prisma.brandConfig.upsert({
      where: { brandId },
      update: { agentPrompt, primaryFonts, colors, guidelines, logoUrl },
      create: {
        brandId,
        agentPrompt: agentPrompt || '',
        primaryFonts: primaryFonts || [],
        colors: colors || [],
        guidelines: guidelines || '',
        logoUrl,
      },
    });

    res.json({ data: config });
  } catch (error) {
    next(error);
  }
});

// ── References ──

settingsRouter.get('/:slug/referencias', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brandId = await getBrandId(req.params.slug);
    const refs = await prisma.reference.findMany({
      where: { brandId },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ data: refs });
  } catch (error) {
    next(error);
  }
});

settingsRouter.post('/:slug/referencias', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = req.params.slug;
    const brandId = await getBrandId(slug);
    const { name, analysisUrl } = req.body;

    if (!name) throw createError(400, 'Reference name is required');

    const ref = await prisma.reference.create({
      data: { name, analysisUrl, brandId, status: 'PENDING', insights: 0 },
    });

    // Respond immediately, analyze in background
    res.status(201).json({ data: ref });

    analyzeReferenceBackground(ref.id, slug, name, analysisUrl).catch(console.error);
  } catch (error) {
    next(error);
  }
});

async function analyzeReferenceBackground(refId: string, slug: string, name: string, analysisUrl?: string) {
  try {
    const brand = await prisma.brand.findUnique({
      where: { slug },
      include: { config: true },
    });

    const brandContext = brand?.config
      ? `Marca: ${brand.name}\nDiretrizes: ${brand.config.guidelines}\nCores: ${brand.config.colors.join(', ')}`
      : `Marca: ${brand?.name || slug}`;

    const genAI = new GoogleGenerativeAI(appConfig.geminiApiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });

    const prompt = `
Contexto da Marca Atual:
${brandContext}

Analise a referência/concorrente "${name}"${analysisUrl ? ` (${analysisUrl})` : ''} e extraia insights acionáveis.

Responda em Markdown com:
1. O que estão fazendo bem
2. Oportunidades que nossa marca pode explorar
3. Sugestão de 3 tipos de posts baseados nessa análise
`;

    const result = await model.generateContent(prompt);
    const insightsText = result.response.text();
    const insightCount = (insightsText.match(/^#{1,3} /gm) || []).length || 3;

    await prisma.reference.update({
      where: { id: refId },
      data: { status: 'ANALYZED', insightsText, insights: insightCount },
    });
  } catch {
    await prisma.reference.update({
      where: { id: refId },
      data: { status: 'FAILED' },
    });
  }
}

settingsRouter.delete('/:slug/referencias/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await prisma.reference.delete({ where: { id } });
    res.json({ message: 'Reference deleted' });
  } catch (error) {
    if ((error as any).code === 'P2025') {
      next(createError(404, 'Reference not found'));
    } else {
      next(error);
    }
  }
});
