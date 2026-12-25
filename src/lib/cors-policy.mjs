function isLocalOrigin(origin) {
  try {
    const u = new URL(origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.local')) return true;
    if (/^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
    return /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  } catch { return false; }
}

/** Returns the CORS allow-origin value, or null to omit the header. */
export function corsAllowOrigin({ origin, host, allowOrigin = '', nodeEnv = 'development' } = {}) {
  const value = String(origin ?? '');
  if (!value) return null;
  const production = nodeEnv === 'production';
  const allow = String(allowOrigin ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  const sameOrigin = value === `http://${host}` || value === `https://${host}`;
  if (sameOrigin) return value;
  if (allow.includes(value)) return value;
  if (allowOrigin === '*' && !production) return '*';
  if (!production && isLocalOrigin(value)) return value;
  return null;
}
