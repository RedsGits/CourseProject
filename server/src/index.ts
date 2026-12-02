import 'temporal-polyfill/global';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import artistRoutes from './routes/artists';
import trackRoutes from './routes/tracks';
import playlistRoutes from './routes/playlists';
import historyRoutes from './routes/history';
import searchRoutes from './routes/search';
import reactionRoutes from './routes/reactions';
import albumRoutes from './routes/albums';
import recommendationRoutes from './routes/recommendations';
import path from 'path';

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowAllOrigins = allowedOrigins.includes('*');

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);

app.use(
  cors({
    origin: allowAllOrigins ? true : allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: true,
  }),
);
app.use(express.json({ limit: process.env.JSON_LIMIT || '10mb' }));

app.use(
  '/uploads',
  express.static(path.join(__dirname, '../uploads'), {
    maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
    fallthrough: false,
  }),
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/artists', artistRoutes);
app.use('/api/tracks', trackRoutes);
app.use('/api/playlists', playlistRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/reactions', reactionRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/recommendations', recommendationRoutes);

app.listen(PORT, HOST, () => {
  console.log(`API listening on ${HOST}:${PORT}`);
});
