import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface StoredAuth {
  salt: string;
  hash: string;
  claimedAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStoredAuth(): StoredAuth | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAuth;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(auth: StoredAuth) {
  ensureDataDir();
  const tmpFile = `${AUTH_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(auth, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_FILE);
}

export function getAuthStatus() {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { configured: true, mode: 'env-passcode' as const };
  }
  const stored = readStoredAuth();
  if (stored) {
    return { configured: true, mode: 'claimed-password' as const };
  }
  return { configured: false, mode: 'setup-required' as const };
}

export function setupInitialAdminPassword(password: string): { ok: boolean; error?: string } {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { ok: false, error: 'Admin passcode is managed by environment secrets.' };
  }
  if (readStoredAuth()) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  if (typeof password !== 'string' || password.trim().length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  writeStoredAuth({
    salt,
    hash: derived,
    claimedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function verifyAdminPassword(password: string): boolean {
  if (typeof password !== 'string' || password.length === 0) return false;
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const stored = readStoredAuth();
  if (!stored) return false;
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function changeAdminPassword(currentPassword: string, newPassword: string): { ok: boolean; error?: string } {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    return { ok: false, error: 'Password is controlled by ADMIN_PASSCODE environment secret.' };
  }
  if (!verifyAdminPassword(currentPassword)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (typeof newPassword !== 'string' || newPassword.trim().length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(newPassword, salt, 64).toString('hex');
  writeStoredAuth({
    salt,
    hash: derived,
    claimedAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function issueSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      iat: Date.now(),
      exp: expiresAt,
      nonce: crypto.randomBytes(12).toString('hex'),
    })
  ).toString('base64url');

  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifySessionToken(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (decoded.sub !== 'admin' || typeof decoded.exp !== 'number') return false;
    return Date.now() < decoded.exp;
  } catch {
    return false;
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Admin authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Unauthorized: Session expired or invalid.' });
    return;
  }
  next();
}
