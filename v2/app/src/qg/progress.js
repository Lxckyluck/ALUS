'use strict';

const { ACTS, CHALLENGES, HINT_GIVERS, MAX_POINTS, hintCost, getAct } = require('../catalog');

const FORME_LEVELS = [
  { min: 0, text: 'Affalé sur le canapé, entouré de papiers de chocolats.' },
  { min: 10, text: 'A réussi à enfiler une chaussette. Une seule.' },
  { min: 30, text: 'Debout, mais il cherche encore ses lunettes (elles sont sur sa tête).' },
  { min: 50, text: 'A repris une couleur normale : rouge vif.' },
  { min: 75, text: 'Fait des pompes avec les rennes. Enfin, il essaie.' },
  { min: 100, text: 'Prêt pour la tournée. OhOhOh !' },
];

const DIRTY_SOCK_THRESHOLD = 5;

function solvedSet(db, agentId) {
  const rows = db.prepare('SELECT challenge_id FROM solves WHERE agent_id = ?').all(agentId);
  return new Set(rows.map((r) => r.challenge_id));
}

function unlockedHints(db, agentId) {
  const rows = db
    .prepare('SELECT challenge_id, hint_index FROM hints WHERE agent_id = ? ORDER BY hint_index')
    .all(agentId);
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.challenge_id)) map.set(row.challenge_id, []);
    map.get(row.challenge_id).push(row.hint_index);
  }
  return map;
}

function isActOpen(act, solved) {
  return act.requires === null || solved.has(act.requires);
}

function isChallengeOpen(challenge, solved) {
  const act = getAct(challenge.act);
  return Boolean(challenge.available) && isActOpen(act, solved);
}

function scoreOf(db, agentId) {
  const solved = solvedSet(db, agentId);
  const hints = unlockedHints(db, agentId);
  let score = 0;
  for (const challenge of CHALLENGES) {
    if (solved.has(challenge.id)) score += challenge.points;
    for (const index of hints.get(challenge.id) || []) score -= hintCost(challenge, index);
  }
  return { score, solved, hints };
}

function formeOf(solved) {
  const earned = CHALLENGES.filter((c) => solved.has(c.id)).reduce((s, c) => s + c.points, 0);
  const percent = Math.round((earned / MAX_POINTS) * 100);
  const level = [...FORME_LEVELS].reverse().find((l) => percent >= l.min);
  return { percent, text: level.text };
}

function badgesOf(db, agentId, solved, hints) {
  const badges = [];
  const firstBlood = db
    .prepare(
      `SELECT s.challenge_id FROM solves s
        WHERE s.agent_id = ?
          AND s.solved_at = (SELECT MIN(solved_at) FROM solves WHERE challenge_id = s.challenge_id)`,
    )
    .all(agentId);
  if (firstBlood.length > 0) {
    badges.push({ id: 'premier-sang', title: 'Premier sang', text: 'Premier agent à résoudre un challenge.' });
  }
  for (const act of ACTS) {
    const inAct = CHALLENGES.filter((c) => c.act === act.id);
    const allSolved = inAct.every((c) => solved.has(c.id));
    const noHint = inAct.every((c) => !(hints.get(c.id) || []).length);
    if (allSolved && noHint) {
      badges.push({ id: `sans-indice-${act.id}`, title: 'Sans indice', text: `${act.title} terminé sans aucun indice.` });
    }
  }
  const decoys = db
    .prepare("SELECT COUNT(*) AS n FROM attempts WHERE agent_id = ? AND outcome = 'decoy'")
    .get(agentId).n;
  if (decoys >= DIRTY_SOCK_THRESHOLD) {
    badges.push({ id: 'chaussette-sale', title: 'Chaussette sale', text: `${decoys} faux flags soumis. Les lutins farceurs t'adorent.` });
  }
  const crypto = CHALLENGES.filter((c) => c.category.includes('Cryptographie'));
  if (crypto.every((c) => solved.has(c.id))) {
    badges.push({ id: 'ami-des-rennes', title: 'Ami des rennes', text: 'Tous les challenges de cryptographie résolus.' });
  }
  if (CHALLENGES.every((c) => solved.has(c.id))) {
    badges.push({ id: 'lutin-or', title: "Lutin d'or", text: 'Toute l’Opération Tournée bouclée.' });
  }
  return badges;
}

function dashboard(db, agent) {
  const { score, solved, hints } = scoreOf(db, agent.id);
  const acts = ACTS.map((act) => ({
    id: act.id,
    title: act.title,
    subtitle: act.subtitle,
    open: isActOpen(act, solved),
    done: CHALLENGES.filter((c) => c.act === act.id).every((c) => solved.has(c.id)),
    challenges: CHALLENGES.filter((c) => c.act === act.id).map((c) => {
      const open = isActOpen(act, solved) && Boolean(c.available);
      const unlocked = hints.get(c.id) || [];
      return {
        id: c.id,
        number: c.number,
        title: c.title,
        category: c.category,
        difficulty: c.difficulty,
        points: c.points,
        available: Boolean(c.available),
        open,
        solved: solved.has(c.id),
        story: open ? c.story : null,
        url: open ? c.url : null,
        hints: open
          ? (c.hints || []).map((text, index) => ({
              index,
              giver: HINT_GIVERS[index],
              cost: hintCost(c, index),
              text: unlocked.includes(index) ? text : null,
            }))
          : [],
      };
    }),
  }));
  return {
    agent: { name: agent.name },
    score,
    maxPoints: MAX_POINTS,
    forme: formeOf(solved),
    badges: badgesOf(db, agent.id, solved, hints),
    acts,
  };
}

function scoreboard(db) {
  const agents = db.prepare('SELECT id, name FROM agents').all();
  const lastSolve = db.prepare('SELECT MAX(solved_at) AS t FROM solves WHERE agent_id = ?');
  return agents
    .map((a) => {
      const { score, solved } = scoreOf(db, a.id);
      return { name: a.name, score, solved: solved.size, last: lastSolve.get(a.id).t || Infinity };
    })
    .filter((row) => row.solved > 0)
    .sort((x, y) => y.score - x.score || x.last - y.last)
    .map(({ name, score, solved }, i) => ({ rank: i + 1, name, score, solved }));
}

module.exports = { dashboard, scoreboard, isChallengeOpen, solvedSet, FORME_LEVELS };
