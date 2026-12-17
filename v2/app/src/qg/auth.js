'use strict';

const crypto = require('node:crypto');

const COOKIE_NAME = 'alus_qg';
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;
const NAME_FORMAT = /^[\p{L}\p{N} _.-]{3,24}$/u;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function checkPassword(password, salt, expectedHex) {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createSession(db, agentId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token_hash, agent_id, created_at) VALUES (?, ?, ?)').run(
    tokenHash(token),
    agentId,
    Date.now(),
  );
  return token;
}

function cookieOptions(config) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: SESSION_TTL_MS,
    path: '/',
  };
}

// Charge l'agent connecté s'il y en a un (req.agent), sans rien bloquer.
function loadAgent(db) {
  const findSession = db.prepare(
    `SELECT agents.id, agents.name, sessions.created_at
       FROM sessions JOIN agents ON agents.id = sessions.agent_id
      WHERE sessions.token_hash = ?`,
  );
  return (req, _res, next) => {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (typeof token === 'string' && /^[0-9a-f]{64}$/.test(token)) {
      const row = findSession.get(tokenHash(token));
      if (row && Date.now() - row.created_at < SESSION_TTL_MS) {
        req.agent = { id: row.id, name: row.name };
      }
    }
    next();
  };
}

function requireAgent(req, res, next) {
  if (!req.agent) {
    return res.status(401).json({ error: "Halte-là ! Identifie-toi au QG d'abord, agent." });
  }
  next();
}

module.exports = {
  COOKIE_NAME,
  NAME_FORMAT,
  hashPassword,
  checkPassword,
  createSession,
  cookieOptions,
  loadAgent,
  requireAgent,
  tokenHash,
};
