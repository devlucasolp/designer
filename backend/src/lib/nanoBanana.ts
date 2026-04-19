import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';

// Nano Banana uses a dedicated API key for heavy design generation
const genAI = new GoogleGenerativeAI(config.nanoBananaApiKey);

export interface Layer {
  id: string;
  type: 'text' | 'image' | 'shape';
  content?: string;
  url?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  zIndex: number;
}

export interface DesignState {
  format: 'carousel' | 'single' | 'story';
  width: number;
  height: number;
  backgroundColor: string;
  layers: Layer[];
}

export async function generateDesign(
  prompt: string,
  brandContext: string,
  format: 'carousel' | 'single' | 'story' = 'single'
): Promise<DesignState[]> {
  const dimensions = {
    carousel: { width: 1080, height: 1080 },
    single: { width: 1080, height: 1080 },
    story: { width: 1080, height: 1920 },
  }[format];

  const systemInstruction = `
Você é o "Nano Banana", um motor avançado de design visual puro.
Seu objetivo é processar briefings e as diretrizes da marca para cuspir um modelo JSON estruturado contendo as camadas (layers) vitais de um post.

Contexto da Marca:
${brandContext}

Regras estritas:
1. Retorne APENAS um Array de objetos JSON (cada objeto representa um slide/página).
2. Use coordenadas x, y relativas ao tamanho ${dimensions.width}x${dimensions.height}.
3. Tipos de layer: "text", "shape" ou "image".
4. Defina as cores de fundo e tipografias de acordo com as diretrizes da marca.
5. Z-index importa (fundo = 0, formas = 1, texto = 2).
`;

  try {
    const nanoBanana = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-lite',
      systemInstruction: systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const result = await nanoBanana.generateContent(
      `Crie o design para: ${prompt}`
    );

    const response = await result.response;
    const raw = response.text() || '[]';
    const pages = JSON.parse(raw);
    return pages.map((page: any) => ({
      ...page,
      width: dimensions.width,
      height: dimensions.height,
    }));
  } catch (error: any) {
    if (error.status === 429) {
      throw new Error('Limite de cota excedido (Free Tier). Por favor, aguarde um minuto e tente novamente.');
    }
    console.error('Error in design generation:', error);
    throw error;
  }
}
