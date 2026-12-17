'use strict';

const path = require('node:path');

// Tous les secrets (flags, fragments) viennent de l'environnement :
// rien de sensible n'est écrit dans le code public.
function readEnv(name, env = process.env) {
  const value = env[name];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3000,
    dataDir: env.DATA_DIR || path.join(__dirname, '..', 'data'),
    cookieSecure: env.COOKIE_SECURE === 'true',
    env,
  };
}

module.exports = { loadConfig, readEnv };
