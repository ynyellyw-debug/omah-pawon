import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { getDb } from './db.js';
import { parseCookies } from './http.js';

export const ADMIN_COOKIE_NAME = 'op_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
let warnedDefaultPin = false;

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function getConfiguredAdminPin(): string {
  const envPin = (process.env.ADMIN_PIN ?? '').trim();
  if (envPin) return envPin;
  if (!warnedDefaultPin) {
    warnedDefaultPin = true;
    console.warn(
      '[Omah Pawon] ADMIN_PIN belum diset — memakai default dev "123456". Wajib diganti di production!'
    );
  }
  return '123456';
}

export function verifyAdminPin(pin: string): boolean {
  const candidate = String(pin ?? '').trim();
  if (!candidate) return false;
  const expected = getConfiguredAdminPin();
  const a = Buffer.from(sha256(candidate), 'hex');
  const b = Buffer.from(sha256(expected), 'hex');
  return crypto.timingSafeEqual(a, b);
}

export async function createAdminSession(): Promise<string> {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  await db.execute(
    'INSERT INTO admin_sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)',
    [tokenHash, now.toISOString(), expiresAt.toISOString()]
  );

  return token;
}

export async function getValidAdminSession(req: IncomingMessage): Promise<string | null> {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!token) return null;

  const db = await getDb();
  const tokenHash = sha256(token);
  const rows = await db.query(
    'SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?',
    [tokenHash]
  );

  if (rows.length === 0) return null;

  const expiresAt = Date.parse(String(rows[0].expires_at));
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    await db.execute('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
    return null;
  }

  return tokenHash;
}

export async function deleteAdminSession(req: IncomingMessage): Promise<void> {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[ADMIN_COOKIE_NAME];
  if (!token) return;
  const db = await getDb();
  await db.execute('DELETE FROM admin_sessions WHERE token_hash = ?', [sha256(token)]);
}

export function isProductionRequest(req: IncomingMessage): boolean {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') return true;
  const proto = String(req.headers['x-forwarded-proto'] ?? '');
  return proto === 'https';
}

export function buildSessionCookie(token: string, isProd: boolean): string {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const secure = isProd ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function buildClearSessionCookie(isProd: boolean): string {
  const secure = isProd ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
