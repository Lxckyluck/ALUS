'use strict';

const crypto = require('node:crypto');
const { CHALLENGES } = require('./catalog');
const { readEnv } = require('./config');

const FRAGMENT_ENVS = ['FRAGMENT_1'];
const FLAG_FORMAT = /^ALUS\{[^{}\s]{3,100}\}$/;

// Charge les flags et fragments depuis l'environnement et refuse de démarrer
// s'il en manque un : mieux vaut un serveur qui ne démarre pas qu'un
// challenge impossible à résoudre.
function loadSecrets(env = process.env) {
  const flags = {};
  const missing = [];
  for (const challenge of CHALLENGES) {
    if (!challenge.available) continue;
    const value = readEnv(challenge.flagEnv, env);
    if (!value) {
      missing.push(challenge.flagEnv);
    } else if (!FLAG_FORMAT.test(value)) {
      throw new Error(`${challenge.flagEnv} doit avoir la forme ALUS{...}, sans espace.`);
    } else {
      flags[challenge.id] = value;
    }
  }
  const fragments = {};
  for (const name of FRAGMENT_ENVS) {
    const value = readEnv(name, env);
    if (!value) missing.push(name);
    else fragments[name] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `Variables manquantes : ${missing.join(', ')}. Copie .env.example en .env et remplis-les.`,
    );
  }
  return { flags, fragments };
}

function sha256(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest();
}

// Comparaison en temps constant, sur des empreintes de même longueur.
function sameSecret(submitted, expected) {
  return crypto.timingSafeEqual(sha256(submitted), sha256(expected));
}

module.exports = { loadSecrets, sameSecret, sha256, FLAG_FORMAT };
