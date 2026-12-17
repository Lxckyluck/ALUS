'use strict';

// Prologue : le flag est écrit dans la console du navigateur par un script
// de la page. La page est générée côté serveur pour que le flag vienne de
// l'environnement et jamais d'un fichier du repo.
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

function createLettreRouter({ secrets }) {
  const router = express.Router();
  const template = fs.readFileSync(path.join(__dirname, '..', 'views', 'lettre.html'), 'utf8');
  // JSON.stringify produit une chaîne JS valide ; on échappe aussi < pour ne
  // jamais pouvoir fermer la balise script.
  const flagJson = JSON.stringify(secrets.flags.lettre).replace(/</g, '\\u003c');
  const page = template.replace('{{FLAG_JSON}}', flagJson);

  router.get('/mission/lettre', (_req, res) => {
    res.type('html').send(page);
  });

  return router;
}

module.exports = { createLettreRouter };
