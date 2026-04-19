import { PrismaClient } from '@prisma/client';
import { generateDesign } from './src/lib/nanoBanana.ts';

const prisma = new PrismaClient();

async function createSephora() {
  const designer = await prisma.user.findUnique({
    where: { email: 'designer@assinatura.com' }
  });

  if (!designer) {
    console.error('Designer user not found. Please run seed first.');
    return;
  }

  // 1. Create Brand "Sephora"
  const brand = await prisma.brand.upsert({
    where: { slug: 'sephora' },
    update: {},
    create: {
      slug: 'sephora',
      name: 'Sephora',
      color: '#000000',
      userId: designer.id,
      config: {
        create: {
          agentPrompt: 'Você é o assistente de design da Sephora. O estilo é minimalista, luxuoso e focado em beleza. Use tipografia elegante e contrastes fortes de preto e branco.',
          primaryFonts: ['Playfair Display', 'Inter'],
          colors: ['#000000', '#FFFFFF', '#808080'],
          guidelines: 'A logo deve sempre estar presente. Use espaços em branco generosos. O preto é o protagonista.',
        }
      }
    },
    include: { config: true }
  });

  console.log('Brand Sephora created/found.');

  // 2. Generate a Post
  const brandContext = `
Marca: ${brand.name}
Diretrizes: ${brand.config?.guidelines || ''}
Cores: ${(brand.config?.colors || []).join(', ')}
Fontes: ${(brand.config?.primaryFonts || []).join(', ')}
`;

  const prompt = 'Crie um post de anúncio para uma nova linha de batons luxuosos da Sephora. Minimalista e elegante.';
  
  try {
    const pages = await generateDesign(prompt, brandContext, 'single');
    
    // 3. Save Post
    const post = await prisma.post.create({
      data: {
        brandId: brand.id,
        type: 'SINGLE_IMAGE',
        status: 'READY',
        content: pages,
      }
    });

    console.log('Post created successfully:', post.id);
  } catch (error) {
    console.error('Error generating design:', error);
  }
}

createSephora()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
