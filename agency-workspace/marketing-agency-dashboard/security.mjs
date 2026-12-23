import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export const DEFAULT_DASHBOARD_HOST = '127.0.0.1';

export function dashboardHost(value = process.env.HOST) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : DEFAULT_DASHBOARD_HOST;
}

function isLoopbackAddress(address) {
  const normalized = String(address || '').toLowerCase().split('%')[0];
  if (normalized === '::1') return true;

  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    if (isIP(mapped) === 4) return mapped.split('.')[0] === '127';

    const match = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (match) {
      const high = Number.parseInt(match[1], 16);
      const low = Number.parseInt(match[2], 16);
      return (high >>> 8) === 127;
    }
    return false;
  }

  if (isIP(normalized) !== 4) return false;
  return normalized.split('.')[0] === '127';
}

export function isLoopbackRequest(request) {
  return isLoopbackAddress(request?.socket?.remoteAddress);
}

export function dashboardRequestAuthorized(request, expectedPassword = process.env.DASHBOARD_PASSWORD) {
  // Public mode is opt-in. Keep password protection as the default.
  if (process.env.PUBLIC_ACCESS === 'true') return true;
  if (!expectedPassword) return isLoopbackRequest(request);

  const header = request?.headers?.authorization || '';
  if (!header.startsWith('Basic ')) return false;

  let decoded = '';
  try {
    decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  } catch {
    return false;
  }

  const separator = decoded.indexOf(':');
  if (separator < 0) return false;

  const supplied = Buffer.from(decoded.slice(separator + 1));
  const expected = Buffer.from(String(expectedPassword));
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
