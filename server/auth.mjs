import crypto from 'node:crypto';
import {
  deleteSessionByToken,
  findSessionWithUser,
  insertSession,
} from './repository.mjs';

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function safeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    phone: row.phone || undefined,
    districtId: row.district_id || undefined,
    stationName: row.station_name || undefined,
    operatorType: row.operator_type || undefined,
    licenseRef: row.license_ref || undefined,
    verificationStatus: row.verification_status || 'approved',
  };
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  await insertSession(token, userId, expiresAt);
  return token;
}

export async function deleteSession(token) {
  if (!token) return;
  await deleteSessionByToken(token);
}

export async function getUserByToken(token) {
  if (!token) return null;
  const row = await findSessionWithUser(token);
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    await deleteSession(token);
    return null;
  }
  return safeUser(row);
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

export function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  req.token = token;
  if (!token) {
    req.user = null;
    next();
    return;
  }
  getUserByToken(token)
    .then((user) => {
      req.user = user;
      next();
    })
    .catch(next);
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  getUserByToken(token)
    .then((user) => {
      if (!user) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      req.token = token;
      req.user = user;
      next();
    })
    .catch(next);
}

export function requireRole(...roles) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      if (!roles.includes(req.user.role)) {
        res.status(403).json({ error: 'You do not have permission for this action.' });
        return;
      }
      next();
    });
  };
}
