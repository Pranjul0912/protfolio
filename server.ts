import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'url';
import { validateContactForm } from './src/lib/validation';
import { projects } from './src/data/projects';
import {
  normalizeGitHubRepoPayload,
  parseGitHubRepoPath,
  type GitHubRepoStats,
} from './src/lib/github';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

let githubCache: { expiresAt: number; payload: { fetchedAt: string; unavailable?: boolean; repos: Record<string, GitHubRepoStats> } } | null = null;
const GITHUB_CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchLiveGitHubRepos() {
  if (githubCache && Date.now() < githubCache.expiresAt) {
    return githubCache.payload;
  }

  const repos: Record<string, GitHubRepoStats> = {};
  let anySuccess = false;

  await Promise.all(
    projects.map(async (project) => {
      const repoPath = parseGitHubRepoPath(project.githubUrl);
      if (!repoPath) return;

      try {
        const response = await fetch(`https://api.github.com/repos/${repoPath}`, {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'pranjul-gupta-portfolio',
          },
          signal: AbortSignal.timeout(4000),
        });

        if (!response.ok) return;
        const json = await response.json();
        const normalized = normalizeGitHubRepoPayload(project.slug, repoPath, json);
        if (normalized) {
          repos[project.slug] = normalized;
          anySuccess = true;
        }
      } catch {
        // Gracefully skip individual repository fetch failures
      }
    }),
  );

  const payload = {
    fetchedAt: new Date().toISOString(),
    unavailable: !anySuccess,
    repos,
  };

  githubCache = {
    expiresAt: Date.now() + (anySuccess ? GITHUB_CACHE_TTL_MS : 60 * 1000),
    payload,
  };

  return payload;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || '';
  const port = Number(process.env.SMTP_PORT || '587');
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const to = process.env.CONTACT_TO_EMAIL?.trim() || '';
  const from = process.env.CONTACT_FROM_EMAIL?.trim() || user;

  const configured = Boolean(host && user && pass && to && Number.isFinite(port));
  return { configured, host, port, secure, user, pass, to, from };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const smtp = getSmtpConfig();
    res.json({
      status: 'ok',
      contactEmailConfigured: smtp.configured,
    });
  });

  app.get('/api/github/repos', async (_req, res) => {
    const payload = await fetchLiveGitHubRepos();
    res.json(payload);
  });

  app.get('/api/contact/status', (_req, res) => {
    const smtp = getSmtpConfig();
    res.json({
      configured: smtp.configured,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const validation = validateContactForm(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({
        delivered: false,
        configured: getSmtpConfig().configured,
        message: 'Please correct the highlighted form fields.',
        errors: validation.errors,
      });
      return;
    }

    const smtp = getSmtpConfig();
    if (!smtp.configured) {
      res.status(503).json({
        delivered: false,
        configured: false,
        message:
          'Email delivery is not configured on the server yet. Please use the direct email link below to send your message.',
      });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
      });

      const { fullName, email, subject, message } = validation.sanitized;

      await transporter.sendMail({
        from: smtp.from,
        to: smtp.to,
        replyTo: email,
        subject: `[Portfolio Contact] ${subject}`,
        text: `Name: ${fullName}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
      });

      res.status(200).json({
        delivered: true,
        configured: true,
        message: 'Your message has been delivered successfully.',
      });
    } catch (error) {
      console.error('Contact form delivery error:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({
        delivered: false,
        configured: true,
        message: 'Unable to send message through the mail server right now. Please try the direct email link below.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.resolve(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
