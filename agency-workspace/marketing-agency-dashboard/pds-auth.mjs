import { timingSafeEqual } from 'node:crypto';

/**
 * Separate role gate for the academic PDS analytics area.
 * Configure distinct usernames/passwords as environment variables.
 * Existing MySupport4U dashboard authentication remains unchanged.
 */
function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ''));
  const right = Buffer.from(String(b ?? ''));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function pdsRoleForRequest(request, env = process.env) {
  const header = request?.headers?.authorization || '';
  if (!header.startsWith('Basic ')) return null;

  let decoded;
  try {
    decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  } catch {
    return null;
  }

  const splitAt = decoded.indexOf(':');
  if (splitAt < 1) return null;
  const username = decoded.slice(0, splitAt);
  const password = decoded.slice(splitAt + 1);

  if (env.PDS_ADMIN_USER && env.PDS_ADMIN_PASSWORD &&
      safeEqual(username, env.PDS_ADMIN_USER) &&
      safeEqual(password, env.PDS_ADMIN_PASSWORD)) return 'admin';

  if (env.PDS_ANALYST_USER && env.PDS_ANALYST_PASSWORD &&
      safeEqual(username, env.PDS_ANALYST_USER) &&
      safeEqual(password, env.PDS_ANALYST_PASSWORD)) return 'analyst';

  return null;
}

export function pdsRoleAllowed(request, allowedRoles, env = process.env) {
  const role = pdsRoleForRequest(request, env);
  return role !== null && allowedRoles.includes(role);
}
