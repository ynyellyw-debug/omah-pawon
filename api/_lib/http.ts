import type { IncomingMessage, ServerResponse } from 'node:http';
import { DomainError } from './domain.js';

export type ApiRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

export type ApiResponse = ServerResponse & {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => void;
};

export function sendJson(res: ApiResponse, statusCode: number, data: unknown): void {
  const payload = JSON.stringify(data);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(payload);
}

export async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      throw new DomainError(400, 'Format JSON tidak valid.');
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};

  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new DomainError(400, 'Format JSON tidak valid.');
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function getQueryParam(req: ApiRequest, key: string): string {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === 'string') return fromQuery;
  if (Array.isArray(fromQuery)) return fromQuery[0] ?? '';

  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    return url.searchParams.get(key) ?? '';
  } catch {
    return '';
  }
}

export function handleApiError(res: ApiResponse, err: unknown): void {
  if (err instanceof DomainError) {
    sendJson(res, err.status, { error: err.message });
    return;
  }
  console.error('[Omah Pawon API Error]', err);
  const code = (err as { code?: string })?.code;
  const safeCode = code && /^[A-Z0-9_]+$/.test(code) ? code : null;
  let hint = 'Terjadi kesalahan pada server.';
  if (safeCode === '28P01') {
    hint = 'Password DATABASE_URL Supabase salah (cek karakter khusus / URL encode).';
  } else if (safeCode === 'ENOTFOUND' || safeCode === 'ENETUNREACH' || safeCode === 'ECONNREFUSED') {
    hint = `Gagal terhubung ke database (${safeCode}). Pastikan memakai Supabase Transaction pooler port 6543.`;
  } else if (safeCode === '42P01') {
    hint = 'Tabel database belum ada. Jalankan supabase/schema.sql di SQL Editor Supabase.';
  } else if (safeCode) {
    hint = `Kesalahan database (${safeCode}).`;
  }
  sendJson(res, 500, { error: hint });
}
