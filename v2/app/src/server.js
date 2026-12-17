'use strict';

const path = require('node:path');
const { loadConfig } = require('./config');
const { loadSecrets } = require('./secrets');
const { openDb } = require('./db');
const { createApp } = require('./app');

const config = loadConfig();
let secrets;
try {
  secrets = loadSecrets();
} catch (err) {
  console.error(`ALUS ne peut pas démarrer : ${err.message}`);
  process.exit(1);
}
const db = openDb(path.join(config.dataDir, 'alus.db'));
const app = createApp({ db, secrets, config });

app.listen(config.port, () => {
  console.log(`ALUS V2 écoute sur le port ${config.port}. OhOhOh !`);
});
