import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getNamanganPrayerTimes, getTashkentDateString } from './prayerService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT) || 3001;

const app = express();

app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'namoz-vaqtlari-namangan',
    tashkentDate: getTashkentDateString(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/prayer-times', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  const result = await getNamanganPrayerTimes({ forceRefresh });

  if (!result.ok) {
    res.status(503).json(result);
    return;
  }

  res.set('Cache-Control', 'public, max-age=300');
  res.json(result);
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Namoz Vaqtlari API server http://localhost:${PORT} da ishga tushdi`);
});
