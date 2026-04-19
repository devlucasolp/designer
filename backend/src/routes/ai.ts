import { Router, Request, Response, NextFunction } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import prisma from '../lib/prisma.js';
import { createError } from '../middleware/errorHandler.js';

export const aiRouter = Router();

// Initialize the SDK
const genAI = new GoogleGenerativeAI(config.geminiApiKey);

/**
 * Helper to fetch brand context (agent prompt, guidelines, identity) 
 * to be prepended as System Instructions to Gemini.
 */
async function getBrandContext(brandSlug: string) {
  const brand = await prisma.brand.findUnique({
    where: { slug: brandSlug },
    include: { config: true },
  });

  if (!brand || !brand.config) return '';

  return `You are an expert design assistant for the brand "${brand.name}".
Brand Guidelines: ${brand.config.guidelines}
Agent Instructions: ${brand.config.agentPrompt}
Brand Colors: ${brand.config.colors.join(', ')}
`;
}

// POST /api/ai/:slug/chat
// Accepts { message: string, history?: [...] } and streams response back
aiRouter.post('/:slug/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { message } = req.body;
    const slug = req.params.slug as string;

    if (!message || typeof message !== 'string') throw createError(400, 'Message is required and must be a string');
    if (!config.geminiApiKey) throw createError(500, 'Gemini API Key is not configured');

    const systemInstruction = await getBrandContext(slug);

    // Setup streaming response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.0-flash-lite',
        systemInstruction: systemInstruction || undefined,
    });

    const result = await model.generateContentStream(message as string);

    for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
             res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
    }

    res.write('data: [DONE]\n\n');
    res.end();

  } catch (error: any) {
    console.error('Gemini error:', error);
    if (!res.headersSent) {
      if (error.status === 429) {
        return next(createError(429, 'Limite de cota excedido. Aguarde um momento.'));
      }
      next(error);
    } else {
      const errorMsg = error.status === 429 ? 'Limite de cota excedido' : 'Generation failed midway';
      res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
      res.end();
    }
  }
});

// POST /api/ai/:slug/analyze-benchmark
// Accepts { content: string } and returns structured insights
aiRouter.post('/:slug/analyze-benchmark', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { content } = req.body;
    const slug = req.params.slug as string;

    if (!content) throw createError(400, 'Content is required for analysis');
    if (!config.geminiApiKey) throw createError(500, 'Gemini API Key is not configured');

    const brandContext = await getBrandContext(slug);

    const prompt = `
Contexto da Marca Atual:
${brandContext}

Analise a seguinte referência/concorrente e extraia insights acionáveis para a nossa marca.
Referência:
"${content}"

Por favor, responda com uma análise estruturada (formato Markdown) focada em:
1. O que eles estão fazendo bem.
2. Oportunidades que nossa marca pode explorar.
3. Sugestão de 3 tipos de posts baseados nessa análise.
`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const insights = response.text() || 'Nenhum insight gerado.';

    res.json({ data: { insights } });
  } catch (error) {
    next(error);
  }
});

// POST /api/ai/:slug/generate-briefing
// Accepts { industry: string, audience: string, keywords: string[] }
aiRouter.post('/:slug/generate-briefing', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { industry, audience, keywords } = req.body;
    const slug = req.params.slug as string;

    if (!industry || !audience) throw createError(400, 'Industry and audience are required');
    if (!config.geminiApiKey) throw createError(500, 'Gemini API Key is not configured');

    const brand = await prisma.brand.findUnique({ where: { slug } });
    if (!brand) throw createError(404, 'Brand not found');

    const prompt = `
Como um Diretor de Arte Especialista em IA, crie as diretrizes de marca (Brand Guidelines) e as instruções do Agente de IA para a marca "${brand.name}".
Setor: ${industry}
Público Alvo: ${audience}
Palavras-chave: ${(keywords || []).join(', ')}

Sua resposta deve estar ESTRITAMENTE no formato JSON com as seguintes chaves:
{
  "guidelines": "Resumo detalhado do tom de voz, identidade visual e regras de comunicação (max 3 parágrafos).",
  "agentPrompt": "Instrução no formato de 'System Prompt' (ex: Você é um assistente de IA focado em... Seu tom deve ser...)",
  "suggestedColors": ["#HEX1", "#HEX2", "#HEX3"]
}
Não retorne Markdown ou outras tags de formatação ao redor do JSON. Apenas o texto JSON puro validável.
`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let rawText = response.text() || '{}';
    // Remove markdown code blocks if gemini still adds them
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();

    let parsedData;
    try {
      parsedData = JSON.parse(rawText);
    } catch (e) {
      throw createError(500, 'Failed to parse Gemini JSON output', 'AI_PARSE_ERROR');
    }

    res.json({ data: parsedData });
  } catch (error) {
    next(error);
  }
});

// POST /api/ai/:slug/generate-design
// Accepts { prompt: string, format: 'single' | 'carousel' | 'story' } 
import { generateDesign } from '../lib/nanoBanana.js';

aiRouter.post('/:slug/generate-design', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { prompt, format = 'single' } = req.body;
    const slug = req.params.slug as string;

    if (!prompt) throw createError(400, 'Prompt is required');
    if (!config.nanoBananaApiKey) throw createError(500, 'Nano Banana API Key is not configured');

    const brand = await prisma.brand.findUnique({
      where: { slug },
      include: { config: true },
    });
    if (!brand) throw createError(404, 'Brand not found');

    const brandContext = `
Marca: ${brand.name}
Diretrizes: ${brand.config?.guidelines || ''}
Cores: ${(brand.config?.colors || []).join(', ')}
Fontes: ${(brand.config?.primaryFonts || []).join(', ')}
`;

    // Pipeline B2: Generate the JSON layers via Nano Banana
    const pages = await generateDesign(prompt, brandContext, format as any);

    // Save as DRAFT Post in the DB
    const postType = format === 'carousel' ? 'CAROUSEL' : format === 'story' ? 'ANIMATION' : 'SINGLE_IMAGE';

    const post = await prisma.post.create({
      data: {
        brandId: brand.id,
        type: postType,
        status: 'DRAFT',
        content: pages as any, // Prisma Json field
      },
    });

    res.status(201).json({ data: post });
  } catch (error) {
    next(error);
  }
});
