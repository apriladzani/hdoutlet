import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { getPool } from './mysql.ts';

export type ApiKeyScope = 'read' | 'write';

export interface ApiKeyInfo {
  id: number;
  name: string;
  key_prefix: string;
  scope: ApiKeyScope;
  active: boolean;
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set when the request was authenticated with an API key. */
      apiKey?: { id: number; name: string; scope: ApiKeyScope };
    }
  }
}

const KEY_PREFIX = 'hdfc_';

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function toInfo(r: RowDataPacket): ApiKeyInfo {
  return {
    id: r.id,
    name: r.name,
    key_prefix: r.key_prefix,
    scope: r.scope,
    active: Boolean(r.is_active),
    last_used_at: r.last_used_at,
    created_at: r.created_at,
    revoked_at: r.revoked_at,
  };
}

export async function initApiKeysTable(): Promise<void> {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS \`api_keys\` (
      \`api_key_id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`name\` VARCHAR(100) NOT NULL,
      \`key_prefix\` VARCHAR(20) NOT NULL,
      \`key_hash\` CHAR(64) NOT NULL,
      \`scope\` VARCHAR(10) NOT NULL DEFAULT 'read',
      \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
      \`last_used_at\` TIMESTAMP NULL DEFAULT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`revoked_at\` TIMESTAMP NULL DEFAULT NULL,
      PRIMARY KEY (\`api_key_id\`),
      UNIQUE KEY \`uq_api_keys_hash\` (\`key_hash\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

const SELECT_COLUMNS =
  'api_key_id AS id, name, key_prefix, scope, is_active, last_used_at, created_at, revoked_at';

export const apiKeyService = {
  async list(): Promise<ApiKeyInfo[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT ${SELECT_COLUMNS} FROM \`api_keys\` ORDER BY api_key_id DESC`
    );
    return rows.map(toInfo);
  },

  /** Creates a key. The plaintext key is returned only here and never stored. */
  async create(data: { name?: string; scope?: string }): Promise<ApiKeyInfo & { api_key: string }> {
    const name = String(data.name || '').trim();
    if (!name) throw new Error('Nama API key wajib diisi');
    if (name.length > 100) throw new Error('Nama API key maksimal 100 karakter');
    const scope: ApiKeyScope = data.scope === 'write' ? 'write' : 'read';
    if (data.scope && data.scope !== 'read' && data.scope !== 'write') {
      throw new Error("Scope harus 'read' atau 'write'");
    }

    const apiKey = KEY_PREFIX + crypto.randomBytes(32).toString('base64url');
    const keyPrefix = apiKey.slice(0, 12);

    const p = getPool();
    const [res] = await p.query<ResultSetHeader>(
      'INSERT INTO `api_keys` (name, key_prefix, key_hash, scope) VALUES (?, ?, ?, ?)',
      [name, keyPrefix, hashKey(apiKey), scope]
    );
    const [rows] = await p.query<RowDataPacket[]>(
      `SELECT ${SELECT_COLUMNS} FROM \`api_keys\` WHERE api_key_id = ?`,
      [res.insertId]
    );
    return { ...toInfo(rows[0]), api_key: apiKey };
  },

  async revoke(id: number): Promise<boolean> {
    const [res] = await getPool().query<ResultSetHeader>(
      'UPDATE `api_keys` SET is_active = 0, revoked_at = CURRENT_TIMESTAMP WHERE api_key_id = ? AND is_active = 1',
      [id]
    );
    return res.affectedRows > 0;
  },

  async verify(apiKey: string): Promise<{ id: number; name: string; scope: ApiKeyScope } | null> {
    if (!apiKey.startsWith(KEY_PREFIX)) return null;
    const p = getPool();
    const [rows] = await p.query<RowDataPacket[]>(
      'SELECT api_key_id AS id, name, scope FROM `api_keys` WHERE key_hash = ? AND is_active = 1 LIMIT 1',
      [hashKey(apiKey)]
    );
    if (rows.length === 0) return null;
    p.query('UPDATE `api_keys` SET last_used_at = CURRENT_TIMESTAMP WHERE api_key_id = ?', [rows[0].id]).catch(
      () => {}
    );
    return { id: rows[0].id, name: rows[0].name, scope: rows[0].scope === 'write' ? 'write' : 'read' };
  },
};

function extractApiKey(req: Request): string | null {
  const header = req.header('x-api-key');
  if (header) return header.trim();
  const auth = req.header('authorization');
  if (auth && auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return null;
}

/**
 * True for fetch() calls made by this app's own frontend in a browser.
 * Browsers set Sec-Fetch-Site automatically and page scripts cannot override it.
 */
function isSameOriginBrowserRequest(req: Request): boolean {
  return req.header('sec-fetch-site') === 'same-origin';
}

/** Paths under /api that never require an API key. */
const PUBLIC_PATHS = new Set(['/health']);

/** Paths that cannot be reached with an API key at all (admin-only). */
const ADMIN_ONLY_PREFIXES = ['/api-keys', '/settings/pin'];

/**
 * Mounted on /api. Lets the app's own frontend through, otherwise requires a
 * valid API key. `read` keys may only use GET/HEAD; `write` keys may use all methods.
 */
export function requireApiKey() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = extractApiKey(req);

    if (!key) {
      if (PUBLIC_PATHS.has(req.path) || isSameOriginBrowserRequest(req)) return next();
      // API key management uses the admin PIN instead of an API key.
      if (req.path === '/api-keys' || req.path.startsWith('/api-keys/')) return next();
      return res
        .status(401)
        .json({ error: 'API key wajib disertakan di header X-API-Key atau Authorization: Bearer <key>' });
    }

    try {
      const info = await apiKeyService.verify(key);
      if (!info) return res.status(401).json({ error: 'API key tidak valid atau sudah dicabut' });

      if (ADMIN_ONLY_PREFIXES.some((p) => req.path === p || req.path.startsWith(p + '/'))) {
        return res.status(403).json({ error: 'Endpoint ini tidak dapat diakses menggunakan API key' });
      }
      if (info.scope === 'read' && req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(403).json({ error: "API key dengan scope 'read' hanya boleh melakukan request GET" });
      }

      req.apiKey = info;
      next();
    } catch (err: any) {
      console.error('Error verifying API key:', err);
      res.status(500).json({ error: 'Gagal memverifikasi API key' });
    }
  };
}

// --- Admin PIN guard for key management (with basic brute-force protection) ---

const MAX_PIN_FAILURES = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;
const pinFailures = new Map<string, { count: number; until: number }>();

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function requireAdminPin(getAdminPin: () => Promise<string>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const state = pinFailures.get(ip);
    if (state && state.count >= MAX_PIN_FAILURES && state.until > now) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan PIN salah. Coba lagi dalam 15 menit.' });
    }

    const pin = String(req.header('x-admin-pin') || '').trim();
    if (!pin) return res.status(401).json({ error: 'PIN admin wajib disertakan di header X-Admin-Pin' });

    try {
      const adminPin = await getAdminPin();
      if (!safeEqual(pin, adminPin)) {
        const count = state && state.until > now ? state.count + 1 : 1;
        pinFailures.set(ip, { count, until: now + PIN_LOCK_MS });
        return res.status(401).json({ error: 'PIN admin salah' });
      }
      pinFailures.delete(ip);
      next();
    } catch (err: any) {
      console.error('Error verifying admin PIN:', err);
      res.status(500).json({ error: 'Gagal memverifikasi PIN admin' });
    }
  };
}
