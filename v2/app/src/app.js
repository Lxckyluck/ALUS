'use strict';

const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const { loadAgent } = require('./qg/auth');
const { createQgRouter } = require('./qg/routes');
const { createLettreRouter } = require('./challenges/lettre');
const { createTraineauxRouter } = require('./challenges/traineaux');
const { createDossiersRouter } = require('./challenges/dossiers');
const { createDreamteamRouter } = require('./challenges/dreamteam');

function createApp({ db, secrets, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use((_req, res, next) => {
    res.set('X-Lutin-De-Garde', 'Gribouille (il dort)');
    next();
  });
  app.use(loadAgent(db));

  const deps = { db, secrets, config };
  app.use('/qg/api', createQgRouter(deps));
  app.use(createLettreRouter(deps));
  app.use(createTraineauxRouter(deps));
  app.use(createDossiersRouter(deps));
  app.use(createDreamteamRouter(deps));

  // Three.js servi depuis node_modules : pas de CDN, le site marche hors ligne.
  const threeDir = path.dirname(require.resolve('three'));
  app.use('/vendor/three/addons', express.static(path.join(threeDir, '..', 'examples', 'jsm'), { maxAge: '7d' }));
  app.use('/vendor/three', express.static(threeDir, { maxAge: '7d' }));

  app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

  app.use((req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/qg/api')) {
      return res.status(404).json({ error: 'Ce lutin est parti en pause chocolat : rien à cette adresse.' });
    }
    res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'JSON illisible. On dirait une lettre écrite par un renne.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Un lutin a trébuché dans les câbles. Réessaie plus tard.' });
  });

  return app;
}

module.exports = { createApp };
