'use strict';

// 1.1 Le comparateur de traîneaux.
// Faille voulue : l'interface ne demande que status=available, mais l'API
// sert aussi les prototypes à qui sait demander.
const express = require('express');

const SLEIGHS = [
  {
    id: 1,
    name: 'Le Classique 1890',
    status: 'available',
    price: 1200,
    speed: 'Trot de renne',
    seats: 1,
    notes: 'Bois massif, grince en virage. Comme le Père Noël.',
  },
  {
    id: 2,
    name: 'Luge Familiale XL',
    status: 'available',
    price: 1800,
    speed: 'Galop tranquille',
    seats: 4,
    notes: 'Porte-gobelet pour chocolat chaud inclus.',
  },
  {
    id: 3,
    name: 'Traîneau Discount',
    status: 'available',
    price: 99,
    speed: 'Ça dépend du vent',
    seats: 1,
    notes: 'Code promo de lancement : ALUS{PR0M0_D3_N03L_-50%}. Offre non cumulable avec le bon sens.',
  },
  {
    id: 4,
    name: 'Brise-Glace 4x4',
    status: 'available',
    price: 3400,
    speed: 'Rapide sur la neige, lent partout ailleurs',
    seats: 2,
    notes: 'Chauffage des sièges. Le Père Noël a demandé si ça chauffe aussi les pieds.',
  },
  {
    id: 5,
    name: 'Le Turbo-Lutin',
    status: 'sold_out',
    price: 4900,
    speed: 'Très rapide',
    seats: 2,
    notes: "Victime de son succès. Tous achetés par les lutins pour faire la course dans l'atelier.",
  },
  {
    id: 6,
    name: 'Le Vieux Fidèle',
    status: 'retired',
    price: 0,
    speed: 'A vu la Révolution industrielle',
    seats: 1,
    notes: "Celui de l'an dernier. Repose en paix dans le garage, à côté de l'imposteur gonflable.",
  },
];

function prototype(flag) {
  return {
    id: 7,
    name: 'Traîneau à réaction de Rudolf',
    status: 'prototype',
    price: 'Sur devis (et sur ordonnance)',
    speed: 'Mach 2, nez rouge en postcombustion',
    seats: 2,
    notes: `Fiche technique confidentielle. Homologation en cours. Numéro de série : ${flag}`,
  };
}

const KNOWN_STATUSES = ['available', 'sold_out', 'retired', 'prototype', 'all'];

function createTraineauxRouter({ secrets }) {
  const router = express.Router();
  const catalog = [...SLEIGHS, prototype(secrets.flags.traineaux)];

  router.get('/api/sleighs', (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'available';
    if (!KNOWN_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Statut inconnu. Le vendeur se gratte la tête sous son bonnet.' });
    }
    const sleighs = status === 'all' ? catalog : catalog.filter((s) => s.status === status);
    res.json({ status, count: sleighs.length, sleighs });
  });

  return router;
}

module.exports = { createTraineauxRouter };
