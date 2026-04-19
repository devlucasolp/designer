import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { requireAuth } from './middleware/auth.js';
import { healthRouter } from './routes/health.js';
import { brandsRouter } from './routes/brands.js';
import { settingsRouter } from './routes/settings.js';
import { authRouter } from './routes/auth.js';
import { aiRouter } from './routes/ai.js';
import { postsRouter } from './routes/posts.js';

const app = express();

// ── Global Middleware ──
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// ── Routes ──
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/brands', requireAuth, brandsRouter);
app.use('/api/settings', requireAuth, settingsRouter);
app.use('/api/ai', requireAuth, aiRouter);
app.use('/api/posts', requireAuth, postsRouter);

// ── Error Handler (must be last) ──
app.use(errorHandler);

export { app };
