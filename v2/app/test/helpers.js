'use strict';

const { openDb } = require('../src/db');
const { loadSecrets } = require('../src/secrets');
const { loadConfig } = require('../src/config');
const { createApp } = require('../src/app');

// Des flags de test, jamais ceux de l'événement.
const TEST_ENV = {
  FLAG_LETTRE: 'ALUS{TEST_LETTRE}',
  FLAG_TRAINEAUX: 'ALUS{TEST_TRAINEAUX}',
  FLAG_DOSSIERS: 'ALUS{TEST_DOSSIERS}',
  FLAG_DREAMTEAM: 'ALUS{TEST_DREAMTEAM}',
  FRAGMENT_1: 'fragment-test-1',
};

async function startServer(env = TEST_ENV) {
  const db = openDb(':memory:');
  const secrets = loadSecrets(env);
  const app = createApp({ db, secrets, config: loadConfig({}) });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, db, close: () => new Promise((r) => server.close(r)) };
}

// Un petit client qui garde le cookie de session.
function client(base) {
  let cookie = '';
  return async function call(path, { method = 'GET', body } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const text = await res.text();
    let data = text;
    try {
      data = JSON.parse(text);
    } catch {
      // page HTML
    }
    return { status: res.status, data };
  };
}

module.exports = { TEST_ENV, startServer, client };
