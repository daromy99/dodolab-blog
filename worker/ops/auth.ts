// 접근 확인.
// - 에이전트: 주소에 든 열쇠를 sha256 으로 바꿔 AGENT_KEYS 에서 찾는다. 원래 열쇠는 어디에도 저장하지 않는다.
// - 광욱님: Cloudflare Access 로그인(설정했다면) 또는 owner 열쇠로 로그인해 받은 서명 쿠키.
// 설정이 비어 있으면 항상 거절한다(fail closed).
import type { Env } from './types';
import { b64url, fromB64url, safeEqual, sha256Hex } from './util';

export const KEY_PATTERN = /^[A-Za-z0-9_-]{24,128}$/;
export const OWNER = 'owner';
export const SESSION_COOKIE = 'ops_owner';
export const SESSION_DAYS = 30;

export function parseKeyMap(raw: string | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [hash, who] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^[0-9a-f]{64}$/.test(hash) && typeof who === 'string' && who) out[hash] = who;
    }
    return out;
  } catch {
    return {};
  }
}

/** 열쇠 → 에이전트 id (또는 'owner'). 모르면 null */
export async function whoHasKey(env: Env, key: string): Promise<string | null> {
  if (!KEY_PATTERN.test(key)) return null;
  const map = parseKeyMap(env.AGENT_KEYS);
  const hash = await sha256Hex(key);
  return map[hash] ?? null;
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
}

export async function makeSession(env: Env, now = Date.now()): Promise<string | null> {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 16) return null;
  const exp = Math.floor(now / 1000) + SESSION_DAYS * 86400;
  return `${exp}.${await hmac(secret, `owner.${exp}`)}`;
}

export async function checkSession(env: Env, value: string | null, now = Date.now()): Promise<boolean> {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 16 || !value) return false;
  const m = value.match(/^(\d{9,12})\.([A-Za-z0-9_-]{20,})$/);
  if (!m) return false;
  if (Number(m[1]) * 1000 < now) return false;
  return safeEqual(await hmac(secret, `owner.${m[1]}`), m[2]);
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function sessionCookie(value: string): string {
  return `${SESSION_COOKIE}=${value}; Path=/ops; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`;
}

export function clearCookie(): string {
  return `${SESSION_COOKIE}=; Path=/ops; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

/* ---------- Cloudflare Access JWT ---------- */

interface Jwk {
  kid: string;
  kty: string;
  n: string;
  e: string;
  alg?: string;
}

let certCache: { team: string; at: number; keys: Jwk[] } | null = null;

async function accessKeys(team: string, fetcher: typeof fetch): Promise<Jwk[]> {
  if (certCache && certCache.team === team && Date.now() - certCache.at < 10 * 60 * 1000) return certCache.keys;
  const res = await fetcher(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) return [];
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  certCache = { team, at: Date.now(), keys };
  return keys;
}

export function resetAccessCache(): void {
  certCache = null;
}

/** Cf-Access-Jwt-Assertion 이 이 팀·이 앱(AUD)의 유효한 토큰인지 */
export async function checkAccessJwt(env: Env, token: string | null, fetcher: typeof fetch = fetch, now = Date.now()): Promise<boolean> {
  const team = env.ACCESS_TEAM_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const aud = env.ACCESS_AUD;
  if (!team || !aud || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(fromB64url(parts[0]))) as { kid?: string; alg?: string };
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1]))) as { aud?: string | string[]; exp?: number; nbf?: number; iss?: string };
    if (header.alg !== 'RS256') return false;
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud)) return false;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 < now) return false;
    if (typeof payload.nbf === 'number' && payload.nbf * 1000 > now + 60_000) return false;
    if (payload.iss !== `https://${team}`) return false;
    const jwk = (await accessKeys(team, fetcher)).find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const sig = fromB64url(parts[2]);
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig as BufferSource, data as BufferSource);
  } catch {
    return false;
  }
}

/** 광욱님인지: Access 토큰 또는 서명 쿠키 */
export async function isOwner(env: Env, request: Request, fetcher: typeof fetch = fetch): Promise<boolean> {
  if (await checkAccessJwt(env, request.headers.get('cf-access-jwt-assertion'), fetcher)) return true;
  return checkSession(env, readCookie(request, SESSION_COOKIE));
}
