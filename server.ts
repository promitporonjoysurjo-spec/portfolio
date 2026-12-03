import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  changeAdminPassword,
  getAuthStatus,
  issueSessionToken,
  requireAdmin,
  setupInitialAdminPassword,
  verifyAdminPassword,
} from './server/auth.ts';
import {
  createInitialSeedData,
  isSafeUrl,
  readPortfolioData,
  toPublicPortfolioData,
  UPLOADS_DIR,
  writePortfolioData,
} from './server/store.ts';
import type { PortfolioData } from './src/types/portfolio.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Simple in-memory IP rate limiter for public contact/feedback submissions
const submissionBuckets = new Map<string, number[]>();
function checkRateLimit(ip: string, limit = 6, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const prev = (submissionBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= limit) {
    submissionBuckets.set(ip, prev);
    return false;
  }
  prev.push(now);
  submissionBuckets.set(ip, prev);
  return true;
}

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_DOC_EXTS = new Set(['.pdf']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isImage = ALLOWED_IMAGE_EXTS.has(ext) && file.mimetype.startsWith('image/');
    const isPdf = ALLOWED_DOC_EXTS.has(ext) && file.mimetype === 'application/pdf';
    if (isImage || isPdf) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP images and PDF documents up to 10MB are allowed.'));
    }
  },
});

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function validatePortfolioUrls(data: PortfolioData): string | null {
  if (!isSafeUrl(data.profile.avatarUrl)) return 'Invalid avatar URL.';
  if (!isSafeUrl(data.profile.heroBannerUrl)) return 'Invalid hero banner URL.';
  if (data.profile.cvUrl && !isSafeUrl(data.profile.cvUrl)) return 'Invalid CV URL.';
  for (const p of data.projects) {
    if (!isSafeUrl(p.thumbnailUrl) || !isSafeUrl(p.githubUrl) || !isSafeUrl(p.demoUrl)) {
      return `Invalid URL in project "${p.title}".`;
    }
    if (p.screenshots.some((s) => !isSafeUrl(s))) return `Invalid screenshot URL in project "${p.title}".`;
  }
  for (const a of data.achievements) {
    if (!isSafeUrl(a.imageUrl) || !isSafeUrl(a.certificateUrl)) {
      return `Invalid URL in achievement "${a.title}".`;
    }
  }
  for (const c of data.certificates) {
    if (!isSafeUrl(c.verificationUrl) || !isSafeUrl(c.fileUrl)) {
      return `Invalid URL in certificate "${c.name}".`;
    }
  }
  for (const s of data.socialLinks) {
    if (!isSafeUrl(s.url)) return `Invalid URL for social platform "${s.platform}".`;
  }
  for (const b of data.blogPosts) {
    if (!isSafeUrl(b.coverImageUrl)) return `Invalid cover image URL in article "${b.title}".`;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded files safely with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Dynamic SEO files
  app.get('/robots.txt', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    const data = toPublicPortfolioData(readPortfolioData());
    const urls = [
      `${baseUrl}/`,
      ...data.projects.map((p) => `${baseUrl}/#project-${encodeURIComponent(p.slug)}`),
      ...data.blogPosts.map((b) => `${baseUrl}/#article-${encodeURIComponent(b.slug)}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${data.updatedAt.slice(0, 10)}</lastmod></url>`).join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Public portfolio read
  app.get('/api/portfolio', (_req, res) => {
    const data = readPortfolioData();
    res.json(toPublicPortfolioData(data));
  });

  // Public contact message submission (spam-protected)
  app.post('/api/public/contact', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`contact:${ip}`)) {
      res.status(429).json({ error: 'Too many submissions. Please wait a few minutes and try again.' });
      return;
    }
    if (req.body?.website_url) {
      // Honeypot triggered — pretend success without storing
      res.status(200).json({ ok: true });
      return;
    }

    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 160);
    const subject = sanitizeText(req.body?.subject, 180);
    const message = sanitizeText(req.body?.message, 3000);

    if (name.length < 2 || !email.includes('@') || subject.length < 2 || message.length < 8) {
      res.status(400).json({ error: 'Please complete all contact fields with valid details.' });
      return;
    }

    const data = readPortfolioData();
    data.contactMessages.unshift({
      id: `msg-${crypto.randomUUID()}`,
      name,
      email,
      subject,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    });
    writePortfolioData(data);
    res.status(201).json({ ok: true });
  });

  // Public visitor feedback submission (moderated before public display)
  app.post('/api/public/feedback', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`feedback:${ip}`)) {
      res.status(429).json({ error: 'Too many submissions. Please wait a few minutes before submitting again.' });
      return;
    }
    if (req.body?.website_url) {
      res.status(200).json({ ok: true });
      return;
    }

    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 160);
    const message = sanitizeText(req.body?.message, 1500);
    const suggestion = sanitizeText(req.body?.suggestion, 1000);
    const rating = Number(req.body?.rating);

    if (name.length < 2 || message.length < 5 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Please provide your name, a valid rating (1-5), and feedback message.' });
      return;
    }

    const data = readPortfolioData();
    data.feedback.unshift({
      id: `fb-${crypto.randomUUID()}`,
      name,
      email: email || undefined,
      rating,
      message,
      suggestion,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    writePortfolioData(data);
    res.status(201).json({ ok: true, status: 'pending' });
  });

  // Auth status & login/setup endpoints
  app.get('/api/auth/status', (_req, res) => {
    res.json(getAuthStatus());
  });

  app.post('/api/auth/setup', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = setupInitialAdminPassword(password);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const session = issueSessionToken();
    res.status(201).json({ token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/auth/login', (req, res) => {
    const status = getAuthStatus();
    if (!status.configured) {
      res.status(400).json({ error: 'Admin password is not configured yet.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }
    const session = issueSessionToken();
    res.json({ token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/auth/change-password', requireAdmin, (req, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const result = changeAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // Protected Admin CMS routes
  app.get('/api/admin/portfolio', requireAdmin, (_req, res) => {
    res.json(readPortfolioData());
  });

  app.put('/api/admin/portfolio', requireAdmin, (req, res) => {
    const incoming = req.body as PortfolioData;
    if (!incoming || !incoming.profile || !incoming.settings) {
      res.status(400).json({ error: 'Invalid portfolio payload.' });
      return;
    }
    const urlError = validatePortfolioUrls(incoming);
    if (urlError) {
      res.status(400).json({ error: urlError });
      return;
    }
    const saved = writePortfolioData(incoming);
    res.json(saved);
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file provided.' });
        return;
      }
      const ext = path.extname(req.file.originalname).toLowerCase();
      res.json({
        url: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        fileType: ext === '.pdf' ? 'pdf' : 'image',
        uploadedAt: new Date().toISOString(),
      });
    });
  });

  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const data = readPortfolioData();
    res.setHeader('Content-Disposition', `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(data);
  });

  app.post('/api/admin/restore', requireAdmin, (req, res) => {
    const incoming = req.body as PortfolioData;
    if (!incoming || !incoming.profile || !incoming.settings || !Array.isArray(incoming.education)) {
      res.status(400).json({ error: 'Invalid backup file format.' });
      return;
    }
    const urlError = validatePortfolioUrls(incoming);
    if (urlError) {
      res.status(400).json({ error: urlError });
      return;
    }
    const saved = writePortfolioData(incoming);
    res.json(saved);
  });

  app.post('/api/admin/reset-seed', requireAdmin, (_req, res) => {
    const fresh = writePortfolioData(createInitialSeedData());
    res.json(fresh);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
