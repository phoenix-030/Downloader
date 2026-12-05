import { Router } from 'express';

const router = Router();

router.get('/providers', (_req, res) => {
  res.json({
    providers: [
      { id: 'yt-dlp', name: 'YouTube and Vimeo video options', enabled: true },
      { id: 'direct', name: 'Direct Media URLs', enabled: true },
      { id: 'html5', name: 'HTML5 Audio/Video Elements', enabled: true },
    ],
    version: '1.0.0',
  });
});

export default router;
