'use strict';

// 1.2 Les dossiers des lutins.
// Faille voulue (IDOR) : la liste ne montre que les dossiers publics, mais
// /api/elves/:id/dossier ne vérifie jamais si le dossier est confidentiel.
const express = require('express');

const FIRST_NAMES = [
  'Pimprenelle', 'Gribouille', 'Biscotte', 'Flocon', 'Cannelle', 'Pistache', 'Grelot',
  'Myrtille', 'Bretzel', 'Clémentine', 'Galette', 'Noisette', 'Paprika', 'Réglisse',
  'Sucre-Orge', 'Tartine', 'Mirabelle', 'Pruneau', 'Chaussette', 'Bigoudi', 'Câlin',
  'Marmelade', 'Gingembre', 'Pompon',
];
const SPECIALTIES = [
  'Emballage de cadeaux carrés', 'Nœuds de ruban (niveau expert)', 'Tri du courrier en retard',
  'Pilotage de luge', 'Dégustation de cookies (contrôle qualité)', 'Réparation de jouets à piles',
  'Repérage des cheminées étroites', 'Chant de Noël (faux mais fort)',
];
const FLAWS = [
  'Mange les bonbons avant de les emballer.', 'Ronfle dans le traîneau.',
  'A peur des chats.', 'Confond gauche et droite.', 'Chante pendant le travail.',
  'Oublie les piles des jouets.', 'Parle aux rennes en verlan.', 'Collectionne les rubans des autres.',
];

// Matricules 17 à 40 : dossiers publics, générés de façon déterministe.
function publicElves() {
  const elves = [];
  for (let id = 17; id <= 40; id += 1) {
    const i = id - 17;
    elves.push({
      id,
      name: `${FIRST_NAMES[i]} ${['le Prudent', 'la Rapide', 'le Distrait', "l'Étoilé"][i % 4]}`,
      classification: 'PUBLIC',
      seniority_years: 2 + ((id * 7) % 30),
      specialty: SPECIALTIES[i % SPECIALTIES.length],
      tour_rating: 40 + ((id * 13) % 45),
      flaw: FLAWS[i % FLAWS.length],
    });
  }
  return elves;
}

function eliteElves(flag) {
  const classification = 'CONFIDENTIEL : ne pas diffuser, même à Rudolf';
  return [
    {
      id: 1,
      name: 'Turbo',
      classification,
      seniority_years: 412,
      specialty: "Chef d'équipe de la tournée. Emballe un cadeau en 0,3 seconde.",
      tour_rating: 100,
      flaw: 'Aucun. Sauf peut-être les chaussettes dépareillées.',
      note_mere_noel: `Recrutement prioritaire. Code d'accréditation : ${flag}`,
    },
    {
      id: 2,
      name: 'Boussole',
      classification,
      seniority_years: 377,
      specialty: 'Navigation sans GPS, de nuit, par temps de blizzard.',
      tour_rating: 98,
      flaw: "Refuse d'admettre qu'il s'est déjà perdu une fois, en 1743.",
      note_mere_noel: 'Indispensable si le Père Noël reperd son plan. Ce qui arrivera.',
    },
    {
      id: 3,
      name: 'Silencieuse',
      classification,
      seniority_years: 350,
      specialty: 'Descente de cheminée sans faire tomber une seule bûche.',
      tour_rating: 97,
      flaw: 'Tellement discrète que personne ne la trouve pour la paie.',
      note_mere_noel: "Pense à l'augmenter. Si on la retrouve.",
    },
    {
      id: 4,
      name: 'Calculette',
      classification,
      seniority_years: 299,
      specialty: 'Optimisation des tournées et des budgets.',
      tour_rating: 95,
      flaw: 'Compte les chocolats des autres.',
      note_mere_noel: 'À garder loin du Père Noël quand il parle de dessert.',
    },
    {
      id: 5,
      name: 'Doudoune',
      classification,
      seniority_years: 288,
      specialty: 'Résistance au froid extrême. A dormi une nuit dans le congélateur à bûches.',
      tour_rating: 94,
      flaw: 'A mangé une partie des bûches dudit congélateur.',
      note_mere_noel: 'Suspect principal dans l’affaire des trois bûches.',
    },
  ];
}

function createDossiersRouter({ secrets }) {
  const router = express.Router();
  const publics = publicElves();
  const elites = eliteElves(secrets.flags.dossiers);
  const byId = new Map([...publics, ...elites].map((e) => [e.id, e]));

  router.get('/api/elves', (_req, res) => {
    res.json({
      public: publics.map(({ id, name, specialty }) => ({ id, name, specialty, dossier: `/api/elves/${id}/dossier` })),
      confidential: {
        count: elites.length,
        message: "Dossiers de l'élite : accès réservé à la Mère Noël. Rien à voir ici, circulez.",
      },
    });
  });

  router.get('/api/elves/:id/dossier', (req, res) => {
    const id = Number(req.params.id);
    const elf = Number.isInteger(id) ? byId.get(id) : undefined;
    if (!elf) {
      return res.status(404).json({ error: 'Ce lutin est parti en pause chocolat. Aucun dossier à ce matricule.' });
    }
    // Faille volontaire : aucune vérification de la classification ici.
    res.json(elf);
  });

  return router;
}

module.exports = { createDossiersRouter };
