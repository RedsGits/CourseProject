import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middleware/auth';
import {
  getHomeRecommendations,
  getMix,
  getRecommendationProfile,
  savePreferredGenres,
} from '../services/recommendations';

const router = Router();
router.use(authenticate);

function shouldExcludeExplicit(value: unknown): boolean {
  return value === '0' || value === 'false';
}

router.get('/', async (req: AuthRequest, res) => {
  try {
    const timeZone = typeof req.query.tz === 'string' ? req.query.tz : undefined;
    const excludeExplicit = shouldExcludeExplicit(req.query.explicit);
    const recommendations = await getHomeRecommendations(req.user!.id, timeZone, excludeExplicit);
    res.json(recommendations);
  } catch (err) {
    console.error('Ошибка рекомендаций:', err);
    res.status(500).json({ error: 'Не удалось построить рекомендации' });
  }
});

router.get('/profile', async (req: AuthRequest, res) => {
  try {
    const profile = await getRecommendationProfile(req.user!.id);
    res.json(profile);
  } catch (err) {
    console.error('Ошибка профиля рекомендаций:', err);
    res.status(500).json({ error: 'Не удалось загрузить профиль' });
  }
});

router.put('/genres', async (req: AuthRequest, res) => {
  const { genres } = req.body as { genres?: unknown };
  try {
    const profile = await savePreferredGenres(req.user!.id, genres);
    res.json(profile);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Не удалось сохранить жанры';
    res.status(400).json({ error: message });
  }
});

router.get('/mix/:id', async (req: AuthRequest, res) => {
  try {
    const timeZone = typeof req.query.tz === 'string' ? req.query.tz : undefined;
    const excludeExplicit = shouldExcludeExplicit(req.query.explicit);
    const mix = await getMix(req.user!.id, String(req.params.id), timeZone, excludeExplicit);
    if (!mix) return res.status(404).json({ error: 'Микс не найден' });
    res.json(mix);
  } catch (err) {
    console.error('Ошибка подборки:', err);
    res.status(500).json({ error: 'Не удалось построить подборку' });
  }
});

export default router;
