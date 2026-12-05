import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Router } from 'express';
import { z } from 'zod';

const media = Router();
const execute = promisify(execFile);
const bundled = resolve(__dirname, '../../bin/yt-dlp.exe');
const binary = process.env.YT_DLP_PATH || (process.platform === 'win32' && existsSync(bundled) ? bundled : 'yt-dlp');
const flags = ['--ignore-config', '--no-playlist', '--no-progress', '--no-warnings',
  '--no-cache-dir', '--socket-timeout', '15', '--retries', '1', '--js-runtimes', 'node'];
const formatId = /^[a-zA-Z0-9_-]{1,64}$/;
const source = z.discriminatedUnion('site', [
  z.object({ site: z.literal('youtube'), id: z.string().regex(/^[\w-]{11}$/) }),
  z.object({ site: z.literal('vimeo'), id: z.string().regex(/^\d{1,16}$/) }),
]);
type Source = z.infer<typeof source>;
const page = (s: Source) => s.site === 'youtube'
  ? 'https://www.youtube.com/watch?v=' + s.id : 'https://vimeo.com/' + s.id;

// Bound the number of external processes across lookup and streaming requests.
let workers = 0;
media.use((_req, res, next) => {
  if (workers >= 4) {
    res.status(429).json({ message: 'Downloader is busy. Try again shortly.' });
    return;
  }
  workers++;
  res.once('close', () => { workers--; });
  next();
});

interface Format {
  format_id: string; ext: string; protocol?: string; has_drm?: boolean;
  vcodec?: string; acodec?: string; height?: number; abr?: number; filesize?: number;
}

media.post('/formats', async (req, res) => {
  const parsed = source.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid video identifier.' }); return; }
  const controller = new AbortController();
  res.once('close', () => controller.abort());
  try {
    const { stdout } = await execute(binary, [...flags, '--dump-single-json', '--', page(parsed.data)], {
      timeout: 45000, maxBuffer: 8 * 1024 * 1024, windowsHide: true, signal: controller.signal,
    });
    const info = JSON.parse(stdout);
    const formats = ((info.formats || []) as Format[])
      .filter(f => !info.is_live && !f.has_drm && formatId.test(f.format_id)
        && ['http', 'https'].includes(f.protocol || '') && /^[a-z0-9]{1,8}$/i.test(f.ext)
        && f.acodec && f.acodec !== 'none')
      .reverse().map(f => ({
        id: f.format_id, format: f.ext.toUpperCase(), fileSize: f.filesize,
        mediaType: f.vcodec && f.vcodec !== 'none' ? 'video' : 'audio',
        quality: f.height ? f.height + 'p' : f.abr ? Math.round(f.abr) + ' kbps' : 'Original audio',
      }));
    res.json({ title: info.title, thumbnailUrl: info.thumbnail, durationSeconds: info.duration, formats });
  } catch (error) {
    if (res.destroyed) return;
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      res.status(503).json({ message: 'Install yt-dlp on the API server to enable video downloads.' });
    } else {
      res.status(502).json({ message: 'yt-dlp could not retrieve formats for this video.' });
    }
  }
});

media.get('/file/:site/:id/:format', (req, res) => {
  const parsed = source.safeParse(req.params);
  const format = String(req.params.format);
  if (!parsed.success || !formatId.test(format)) {
    res.status(400).json({ message: 'Invalid download option.' }); return;
  }
  const process = spawn(binary, [...flags, '--match-filter', '!is_live', '-f',
    format + '[protocol~="^https?$"][acodec!=none]', '-o', '-', '--', page(parsed.data)],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  const timer = setTimeout(() => process.kill(), 30 * 60 * 1000);
  res.once('close', () => { clearTimeout(timer); process.kill(); });
  res.type('application/octet-stream');
  process.stdout.pipe(res, { end: false });
  const fail = () => {
    if (res.destroyed || res.writableEnded) return;
    if (res.headersSent) res.destroy();
    else res.status(502).type('json').send({ message: 'The selected format could not be downloaded.' });
  };
  process.once('error', fail);
  process.once('close', code => {
    if (code === 0 && res.headersSent) res.end();
    else fail();
  });
});

export default media;
