import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../lib/prisma.js';
import { createError } from '../middleware/errorHandler.js';

export const postsRouter = Router();

// GET /api/posts/:id - Get single post with its content
postsRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        brand: true
      }
    });

    if (!post) throw createError(404, 'Post not found');
    res.json({ data: post });
  } catch (error) {
    next(error);
  }
});

// PUT /api/posts/:id - Update post content
postsRouter.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const { content, status } = req.body;

    const post = await prisma.post.update({
      where: { id },
      data: { content, status },
    });

    res.json({ data: post });
  } catch (error) {
    if ((error as any).code === 'P2025') {
       next(createError(404, 'Post not found'));
    } else {
       next(error);
    }
  }
});
