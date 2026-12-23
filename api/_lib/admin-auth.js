// ============================================================================
// Server-Side Admin Session Helper (HttpOnly HMAC-SHA256 Signed Cookie)
// Dipakai oleh /api/admin/login, /api/admin/session, /api/admin/logout, /api/sync/push
// ============================================================================
const crypto = require('node:crypto');

const COOKIE_NAME = 'kdmp_admin_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 hari

// Nilai default dev sementara — wajib diganti lewat Vercel Environment Variables (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_SESSION_SECRET)
const DEFAULT_DEV_EMAIL = 'aswanggaangga74@gmail.com';
const DEFAULT_DEV_PASSWORD = '240101';

function getAdminConfig() {
  const email = (process.env.ADMIN_EMAIL || DEFAULT_DEV_EMAIL).trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || DEFAULT_DEV_PASSWORD);
  const fullName = (process.env.ADMIN_FULL_NAME || 'Super Admin KDMP Desa Pawidean').trim();
  const usingDefaultPassword = !process.env.ADMIN_PASSWORD;
  const secret = String(
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SHEETS_SYNC_SECRET ||
    `kdmp-pawidean-session-v1:${email}:${password}`
  );
  return { email, password, fullName, secret, usingDefaultPassword };
}

function getSupabasePublicConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  return { url, anonKey, configured: Boolean(url && anonKey) };
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payloadObj) {
  const { secret } = getAdminConfig();
  const body = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const { secret } = getAdminConfig();
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.exp && Date.now() > Number(parsed.exp)) return null;
    if (!['super_admin', 'unit_admin'].includes(parsed.role)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function parseCookies(req) {
  const header = (req && req.headers && req.headers.cookie) || '';
  const map = {};
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k) {
      try { map[k] = decodeURIComponent(v); } catch (_) { map[k] = v; }
    }
  });
  return map;
}

function readAdminSession(req) {
  const cookies = parseCookies(req);
  const raw = cookies[COOKIE_NAME];
  return verifySessionToken(raw);
}

function isSecureRequest(req) {
  const proto = (req && req.headers && (req.headers['x-forwarded-proto'] || req.headers['x-forwarded-protocol'])) || '';
  return proto === 'https' || process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
}

function setAdminCookie(req, res, sessionObj) {
  const payload = {
    email: sessionObj.email,
    label: sessionObj.label,
    role: sessionObj.role,
    roleLabel: sessionObj.roleLabel,
    unitSlug: sessionObj.unitSlug || 'pawidean',
    authMode: sessionObj.authMode || 'cookie',
    iat: Date.now(),
    exp: Date.now() + SESSION_MAX_AGE_SEC * 1000
  };
  const token = signPayload(payload);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SEC}`
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
  return payload;
}

function clearAdminCookie(req, res) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyEnvCredentials(email, password) {
  const cfg = getAdminConfig();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  return timingSafeEqualStr(cleanEmail, cfg.email) && timingSafeEqualStr(cleanPass, cfg.password);
}

module.exports = {
  COOKIE_NAME,
  getAdminConfig,
  getSupabasePublicConfig,
  readAdminSession,
  setAdminCookie,
  clearAdminCookie,
  verifyEnvCredentials
};
