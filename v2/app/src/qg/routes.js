'use strict';

const express = require('express');
const { getChallenge, DECOY_FLAGS } = require('../catalog');
const { sameSecret, FLAG_FORMAT } = require('../secrets');
const {
  COOKIE_NAME,
  NAME_FORMAT,
  hashPassword,
  checkPassword,
  createSession,
  cookieOptions,
  requireAgent,
  tokenHash,
} = require('./auth');
const { dashboard, scoreboard, isChallengeOpen, solvedSet } = require('./progress');

const SUBMITS_PER_MINUTE = 10;

const CORRECT = [
  'Bien joué, agent ! Le Père Noël a renversé son chocolat chaud de surprise.',
  'Flag validé. Quelque part, un lutin vient de gagner un pari sur toi.',
  "Excellent ! La Mère Noël a hoché la tête. C'est rare.",
];
const WRONG = [
  'Raté. Un lutin a pouffé de rire au fond de la salle.',
  "Non. Même Rudolf, qui n'a jamais lu un livre, l'aurait vu.",
  "Ce n'est pas ça. Le Père Noël se rendort, déçu.",
  'Perdu. Les rennes échangent un regard gêné.',
];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function createQgRouter({ db, secrets, config }) {
  const router = express.Router();
  const recentSubmits = new Map();

  function rateLimited(agentId) {
    const now = Date.now();
    const recent = (recentSubmits.get(agentId) || []).filter((t) => now - t < 60_000);
    if (recent.length >= SUBMITS_PER_MINUTE) return true;
    recent.push(now);
    recentSubmits.set(agentId, recent);
    return false;
  }

  function startSession(res, agentId) {
    const token = createSession(db, agentId);
    res.cookie(COOKIE_NAME, token, cookieOptions(config));
  }

  router.post('/register', (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!NAME_FORMAT.test(name)) {
      return res.status(400).json({ error: "Nom d'agent : 3 à 24 lettres, chiffres, espaces, . _ ou -." });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Mot de passe : 8 caractères minimum. Même les lutins font mieux que « 1234 ».' });
    }
    const exists = db.prepare('SELECT 1 FROM agents WHERE name = ?').get(name);
    if (exists) {
      return res.status(409).json({ error: 'Ce nom de code est déjà pris par un autre agent.' });
    }
    const { hash, salt } = hashPassword(password);
    const result = db
      .prepare('INSERT INTO agents (name, pass_hash, salt, created_at) VALUES (?, ?, ?, ?)')
      .run(name, hash, salt, Date.now());
    startSession(res, Number(result.lastInsertRowid));
    res.status(201).json({ message: `Bienvenue à l'ALUS, agent ${name}.` });
  });

  router.post('/login', (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const agent = db.prepare('SELECT id, name, pass_hash, salt FROM agents WHERE name = ?').get(name);
    if (!agent || !checkPassword(password, agent.salt, agent.pass_hash)) {
      return res.status(401).json({ error: 'Identifiants incorrects. La Mère Noël note ton nom dans son carnet.' });
    }
    startSession(res, agent.id);
    res.json({ message: `Content de te revoir, agent ${agent.name}.` });
  });

  router.post('/logout', (req, res) => {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (typeof token === 'string') {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token));
    }
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.json({ message: 'À bientôt, agent.' });
  });

  router.get('/me', requireAgent, (req, res) => {
    res.json(dashboard(db, req.agent));
  });

  router.get('/scoreboard', (_req, res) => {
    res.json(scoreboard(db));
  });

  router.post('/submit', requireAgent, (req, res) => {
    const challenge = getChallenge(req.body.challenge);
    const flag = typeof req.body.flag === 'string' ? req.body.flag.trim() : '';
    if (!challenge) {
      return res.status(404).json({ error: 'Ce lutin est parti en pause chocolat : challenge inconnu.' });
    }
    const solved = solvedSet(db, req.agent.id);
    if (!isChallengeOpen(challenge, solved)) {
      return res.status(403).json({ error: "La Mère Noël t'a vu : cette mission n'est pas encore ouverte." });
    }
    if (rateLimited(req.agent.id)) {
      return res.status(429).json({ error: 'Doucement ! Les lutins de la vérification ne tapent qu’avec deux doigts. Réessaie dans une minute.' });
    }
    const logAttempt = (outcome) =>
      db
        .prepare('INSERT INTO attempts (agent_id, challenge_id, outcome, at) VALUES (?, ?, ?, ?)')
        .run(req.agent.id, challenge.id, outcome, Date.now());

    if (solved.has(challenge.id)) {
      return res.json({ result: 'already', message: 'Tu as déjà ce flag. Le Père Noël radote, pas toi.' });
    }
    if (DECOY_FLAGS.some((decoy) => decoy === flag)) {
      logAttempt('decoy');
      return res.json({ result: 'decoy', message: 'HAHA, bien essayé ! Ce flag est un leurre des lutins farceurs. Une chaussette sale de plus pour toi.' });
    }
    if (!FLAG_FORMAT.test(flag)) {
      logAttempt('wrong');
      return res.json({ result: 'wrong', message: 'Un flag ressemble à ALUS{...}. Là, on dirait une liste de courses.' });
    }
    if (!sameSecret(flag, secrets.flags[challenge.id])) {
      logAttempt('wrong');
      return res.json({ result: 'wrong', message: pick(WRONG) });
    }
    logAttempt('correct');
    db.prepare('INSERT INTO solves (agent_id, challenge_id, solved_at) VALUES (?, ?, ?)').run(
      req.agent.id,
      challenge.id,
      Date.now(),
    );
    res.json({ result: 'correct', message: pick(CORRECT), points: challenge.points });
  });

  router.post('/hints', requireAgent, (req, res) => {
    const challenge = getChallenge(req.body.challenge);
    const index = Number(req.body.index);
    if (!challenge || !Array.isArray(challenge.hints) || !Number.isInteger(index) || !challenge.hints[index]) {
      return res.status(404).json({ error: 'Aucun lutin ne connaît cet indice.' });
    }
    if (!isChallengeOpen(challenge, solvedSet(db, req.agent.id))) {
      return res.status(403).json({ error: "La Mère Noël t'a vu : cette mission n'est pas encore ouverte." });
    }
    const unlocked = db
      .prepare('SELECT hint_index FROM hints WHERE agent_id = ? AND challenge_id = ?')
      .all(req.agent.id, challenge.id)
      .map((r) => r.hint_index);
    if (!unlocked.includes(index)) {
      for (let previous = 0; previous < index; previous += 1) {
        if (!unlocked.includes(previous)) {
          return res.status(409).json({ error: 'Les lutins parlent chacun leur tour : débloque les indices dans l’ordre.' });
        }
      }
      db.prepare('INSERT INTO hints (agent_id, challenge_id, hint_index, unlocked_at) VALUES (?, ?, ?, ?)').run(
        req.agent.id,
        challenge.id,
        index,
        Date.now(),
      );
    }
    res.json({ index, text: challenge.hints[index] });
  });

  return router;
}

module.exports = { createQgRouter };
