'use strict';

// Le catalogue décrit l'histoire, les points et les indices de chaque challenge.
// Les flags ne sont PAS ici : chaque challenge disponible nomme la variable
// d'environnement qui contient son flag (flagEnv).

const ACTS = [
  { id: 'prologue', title: 'Prologue', subtitle: 'La lettre du Père Noël', requires: null },
  { id: 'acte1', title: 'Acte 1', subtitle: 'Le grand recrutement', requires: 'lettre' },
  { id: 'acte2', title: 'Acte 2', subtitle: 'Le plan perdu', requires: 'dreamteam' },
  { id: 'acte3', title: 'Acte 3', subtitle: 'Le festin du Père Noël', requires: 'plan-officiel' },
  { id: 'final', title: 'Final', subtitle: 'Le Grimoire des Actions v2', requires: 'festin' },
];

// Coût des indices, en part des points du challenge :
// Lutin Bavard (gratuit), Lutin Paranoïaque (10 %), Mère Noël (25 %).
const HINT_GIVERS = ['Lutin Bavard', 'Lutin Paranoïaque', 'Mère Noël'];
const HINT_COST_RATIOS = [0, 0.1, 0.25];

const CHALLENGES = [
  {
    id: 'lettre',
    act: 'prologue',
    number: '0',
    title: 'La lettre du Père Noël',
    category: 'Web client',
    difficulty: 'Facile',
    points: 100,
    available: true,
    flagEnv: 'FLAG_LETTRE',
    url: '/mission/lettre',
    story:
      "Le Père Noël, en peignoir et cerné de boîtes de chocolats vides, t'a écrit. Il paraît qu'un badge d'agent provisoire traîne quelque part dans sa lettre.",
    hints: [
      "Les lutins adorent laisser des mots doux là où personne ne regarde.",
      "Clic droit, « Afficher le code source de la page ». Lis vraiment tout.",
      "Ouvre les outils de développement (F12) et va dans l'onglet Console.",
    ],
  },
  {
    id: 'traineaux',
    act: 'acte1',
    number: '1.1',
    title: 'Le comparateur de traîneaux',
    category: 'Web client',
    difficulty: 'Facile',
    points: 100,
    available: true,
    flagEnv: 'FLAG_TRAINEAUX',
    url: '/traineaux.html',
    story:
      "Le vieux traîneau a rendu l'âme l'an dernier. Le concessionnaire du Pôle Nord affiche ses modèles disponibles, mais le Père Noël rêve de quelque chose de plus… rapide.",
    hints: [
      'Le vendeur a dit « disponibles ». Et les autres ?',
      "Regarde l'onglet Réseau quand le catalogue se charge, puis le JavaScript de la page.",
      "Le paramètre status de l'API accepte d'autres valeurs qu'available. Un lutin développeur a laissé un commentaire dans traineaux.js.",
    ],
  },
  {
    id: 'dossiers',
    act: 'acte1',
    number: '1.2',
    title: 'Les dossiers des lutins',
    category: 'Web serveur',
    difficulty: 'Facile',
    points: 100,
    available: true,
    flagEnv: 'FLAG_DOSSIERS',
    url: '/lutins.html',
    story:
      "Pour la tournée, il faut les meilleurs lutins. Problème : les dossiers de l'élite sont classés confidentiels et la Mère Noël garde la clé de l'armoire.",
    hints: [
      'Les meilleurs lutins sont arrivés les premiers.',
      "Regarde l'adresse appelée quand tu ouvres un dossier public. Le numéro, c'est le matricule.",
      "L'API ne vérifie pas si tu as le droit de lire un dossier. Essaie les matricules de 1 à 5.",
    ],
  },
  {
    id: 'dreamteam',
    act: 'acte1',
    number: '1.3',
    title: 'La dream team',
    category: 'Programmation',
    difficulty: 'Moyen',
    points: 200,
    available: true,
    flagEnv: 'FLAG_DREAMTEAM',
    url: '/dreamteam.html',
    story:
      "Le service RH des lutins envoie 500 candidatures et le règlement du Père Noël. Il faut l'équipe de 8 en moins de 10 secondes, sinon il retourne se coucher.",
    hints: [
      "10 secondes, même Rudolf n'est pas si rapide. Un script, peut-être ?",
      "Récupère les candidats et le règlement en JSON, applique les règles dans l'ordre, puis renvoie les 8 matricules avec le jeton reçu.",
      "En Python : requests.get(BASE + '/api/dreamteam/candidates').json(), un filtre, un tri sur (-score, id), une boucle qui saute les disputes et les dépassements de budget, puis requests.post(BASE + '/api/dreamteam/submit', json={'token': ..., 'team': [...]}).",
    ],
  },
  { id: 'selfie', act: 'acte2', number: '2.1', title: 'Le selfie de la veille', category: 'Stéganographie', difficulty: 'Facile', points: 100 },
  { id: 'carte', act: 'acte2', number: '2.2', title: 'La carte pixelisée', category: 'Stéganographie', difficulty: 'Moyen', points: 200 },
  { id: 'carnet', act: 'acte2', number: '2.3', title: "Le carnet d'adresses chiffré", category: 'Cryptographie', difficulty: 'Moyen', points: 200 },
  { id: 'plan-officiel', act: 'acte2', number: '2.4', title: 'Le plan officiel', category: 'Web serveur', difficulty: 'Moyen', points: 200 },
  { id: 'courses', act: 'acte3', number: '3.1', title: 'Les courses du festin', category: 'Web serveur', difficulty: 'Moyen', points: 200 },
  { id: 'vip', act: 'acte3', number: '3.2', title: 'La carte VIP de la salle', category: 'Cryptographie', difficulty: 'Moyen', points: 200 },
  { id: 'avis', act: 'acte3', number: '3.3', title: 'Les avis sur les animateurs', category: 'Web client', difficulty: 'Difficile', points: 300 },
  { id: 'festin', act: 'acte3', number: '3.4', title: 'Le festin parfait', category: 'Programmation', difficulty: 'Difficile', points: 300 },
  { id: 'grimoire', act: 'final', number: 'F', title: 'Le Grimoire des Actions v2', category: 'Web serveur + crypto', difficulty: 'Final', points: 500 },
];

// Leurres : des flags qui ont la bonne forme mais qui ne valent rien.
// Les soumettre ne coûte rien, mais rapproche du badge « Chaussette sale ».
const DECOY_FLAGS = ['ALUS{HAHA_N1CE_TRY}', 'ALUS{AGAIN?_Y0U_ARE_NAUGHTY}', 'ALUS{PR0M0_D3_N03L_-50%}'];

function hintCost(challenge, index) {
  return Math.round(challenge.points * (HINT_COST_RATIOS[index] ?? 0));
}

function getChallenge(id) {
  return CHALLENGES.find((c) => c.id === id) || null;
}

function getAct(id) {
  return ACTS.find((a) => a.id === id) || null;
}

const MAX_POINTS = CHALLENGES.reduce((sum, c) => sum + c.points, 0);

module.exports = {
  ACTS,
  CHALLENGES,
  DECOY_FLAGS,
  HINT_GIVERS,
  HINT_COST_RATIOS,
  MAX_POINTS,
  hintCost,
  getChallenge,
  getAct,
};
