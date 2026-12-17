'use strict';

// 1.3 La dream team.
// Pas de faille ici : un vrai petit défi de programmation. Chaque demande
// génère 500 candidats aléatoires et un jeton valable 10 secondes. Les règles
// donnent une seule équipe possible, que le serveur calcule de son côté.
const crypto = require('node:crypto');
const express = require('express');

const CANDIDATES = 500;
const TEAM_SIZE = 8;
const BUDGET = 300;
const MIN_COLD = 60;
const MAX_CHOCOLATES = 30;
const TIME_LIMIT_MS = 10_000;
const MAX_OPEN_INSTANCES = 5_000;

const RULES = [
  `Écarter les lutins dont la resistance_froid est inférieure à ${MIN_COLD} : le Père Noël ne veut pas de frileux.`,
  `Écarter les lutins qui ont mangé plus de ${MAX_CHOCOLATES} chocolats cette semaine (chocolats_semaine) : ils mangeraient les cadeaux.`,
  'Score de chaque lutin restant = vitesse × 2 + emballage × 3 + resistance_froid.',
  'Trier par score décroissant. En cas d’égalité, le plus petit id passe devant.',
  'Parcourir la liste dans cet ordre et prendre chaque lutin, SAUF s’il déteste un lutin déjà pris, ou si un lutin déjà pris le déteste (champ deteste).',
  `Sauter aussi un lutin si son salaire ferait dépasser le budget total de ${BUDGET} chocolats.`,
  `S'arrêter dès que l'équipe compte ${TEAM_SIZE} lutins.`,
  `Envoyer en POST sur /api/dreamteam/submit le JSON {"token": "...", "team": [ids]} en moins de ${TIME_LIMIT_MS / 1000} secondes.`,
];

const SYLLABLES = ['bri', 'zou', 'pim', 'gla', 'flo', 'tin', 'nou', 'ka', 'rel', 'mi', 'po', 'chu', 'li', 'ber', 'tou', 'ne'];
const TITLES = ['le Vif', 'la Douce', 'le Frileux', "l'Étourdi", 'la Costaude', 'le Gourmand', 'la Sage', 'le Bavard'];

function randomInt(min, max) {
  return crypto.randomInt(min, max + 1);
}

function elfName() {
  const n = randomInt(2, 3);
  let name = '';
  for (let i = 0; i < n; i += 1) name += SYLLABLES[randomInt(0, SYLLABLES.length - 1)];
  return `${name[0].toUpperCase()}${name.slice(1)} ${TITLES[randomInt(0, TITLES.length - 1)]}`;
}

function generateElves() {
  const elves = [];
  for (let id = 1; id <= CANDIDATES; id += 1) {
    elves.push({
      id,
      nom: elfName(),
      vitesse: randomInt(1, 100),
      emballage: randomInt(1, 100),
      resistance_froid: randomInt(1, 100),
      chocolats_semaine: randomInt(0, 50),
      salaire: randomInt(10, 60),
      deteste: [],
    });
  }
  for (const elf of elves) {
    const grudges = randomInt(0, 3);
    for (let i = 0; i < grudges; i += 1) {
      const other = randomInt(1, CANDIDATES);
      if (other !== elf.id && !elf.deteste.includes(other)) elf.deteste.push(other);
    }
  }
  return elves;
}

function scoreOf(elf) {
  return elf.vitesse * 2 + elf.emballage * 3 + elf.resistance_froid;
}

// L'équipe attendue, en appliquant les règles à la lettre.
function expectedTeam(elves) {
  const eligible = elves
    .filter((e) => e.resistance_froid >= MIN_COLD && e.chocolats_semaine <= MAX_CHOCOLATES)
    .sort((a, b) => scoreOf(b) - scoreOf(a) || a.id - b.id);
  const team = [];
  let spent = 0;
  for (const elf of eligible) {
    if (team.length === TEAM_SIZE) break;
    if (spent + elf.salaire > BUDGET) continue;
    if (team.some((t) => t.deteste.includes(elf.id) || elf.deteste.includes(t.id))) continue;
    team.push(elf);
    spent += elf.salaire;
  }
  return team.length === TEAM_SIZE ? team.map((e) => e.id) : null;
}

function createDreamteamRouter({ secrets }) {
  const router = express.Router();
  const instances = new Map();

  function cleanup() {
    const now = Date.now();
    for (const [token, instance] of instances) {
      if (now > instance.expires + 60_000) instances.delete(token);
    }
  }

  router.get('/api/dreamteam/candidates', (_req, res) => {
    cleanup();
    if (instances.size >= MAX_OPEN_INSTANCES) {
      return res.status(503).json({ error: 'Le service RH est débordé. Réessaie dans une minute.' });
    }
    let elves;
    let team = null;
    while (!team) {
      elves = generateElves();
      team = expectedTeam(elves);
    }
    const token = crypto.randomBytes(16).toString('hex');
    const expires = Date.now() + TIME_LIMIT_MS;
    instances.set(token, { team, expires });
    res.json({
      token,
      expires_in_ms: TIME_LIMIT_MS,
      rules: RULES,
      candidates: elves,
    });
  });

  router.post('/api/dreamteam/submit', (req, res) => {
    const token = typeof req.body.token === 'string' ? req.body.token : '';
    const instance = instances.get(token);
    if (!instance) {
      return res.status(404).json({ error: 'Jeton inconnu. Le service RH a perdu ton dossier (ou tu l’as inventé).' });
    }
    instances.delete(token); // un seul essai par jeton
    if (Date.now() > instance.expires) {
      return res.status(408).json({ error: 'Trop tard ! Le Père Noël s’est rendormi. Demande de nouveaux candidats.' });
    }
    const team = Array.isArray(req.body.team) ? req.body.team.map(Number) : [];
    const expected = new Set(instance.team);
    const correct = team.length === expected.size && new Set(team).size === team.length && team.every((id) => expected.has(id));
    if (!correct) {
      return res.status(422).json({ error: 'Ce n’est pas la bonne équipe. Deux de tes lutins se sont déjà disputés pour une chaussette.' });
    }
    res.json({
      message: 'Équipe validée ! Le Père Noël a souri pour la première fois depuis trois jours.',
      flag: secrets.flags.dreamteam,
      fragment: {
        number: 1,
        value: secrets.fragments.FRAGMENT_1,
        note: 'Garde précieusement ce fragment de clé : il servira au final. Il ouvre aussi l’acte 2.',
      },
    });
  });

  return router;
}

module.exports = { createDreamteamRouter, expectedTeam, scoreOf, RULES };
