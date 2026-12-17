'use strict';

// Tests du QG des agents : comptes, soumission, indices, déblocage des actes.
// Ils n'utilisent que des flags de test et ne révèlent aucune solution.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { loadSecrets } = require('../src/secrets');
const { TEST_ENV, startServer, client } = require('./helpers');

let server;
before(async () => {
  server = await startServer();
});
after(() => server.close());

test('le serveur refuse de démarrer sans flag', () => {
  const env = { ...TEST_ENV };
  delete env.FLAG_DOSSIERS;
  assert.throws(() => loadSecrets(env), /FLAG_DOSSIERS/);
});

test('le serveur refuse un flag mal formé', () => {
  assert.throws(() => loadSecrets({ ...TEST_ENV, FLAG_LETTRE: 'pas un flag' }), /ALUS/);
});

test('inscription, connexion et tableau de bord', async () => {
  const call = client(server.base);
  assert.equal((await call('/qg/api/me')).status, 401);
  assert.equal((await call('/qg/api/register', { method: 'POST', body: { name: 'Agent Test', password: 'court' } })).status, 400);
  const reg = await call('/qg/api/register', { method: 'POST', body: { name: 'Agent Test', password: 'chocolat123' } });
  assert.equal(reg.status, 201);
  const me = await call('/qg/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.agent.name, 'Agent Test');
  assert.equal(me.data.score, 0);
  assert.equal(me.data.acts.find((a) => a.id === 'prologue').open, true);
  assert.equal(me.data.acts.find((a) => a.id === 'acte1').open, false);
  // Le flag n'apparaît jamais dans le tableau de bord.
  assert.ok(!JSON.stringify(me.data).includes('TEST_'));

  const again = await call('/qg/api/register', { method: 'POST', body: { name: 'agent test', password: 'chocolat123' } });
  assert.equal(again.status, 409);

  const other = client(server.base);
  assert.equal((await other('/qg/api/login', { method: 'POST', body: { name: 'Agent Test', password: 'mauvais!!' } })).status, 401);
  assert.equal((await other('/qg/api/login', { method: 'POST', body: { name: 'Agent Test', password: 'chocolat123' } })).status, 200);
});

test('soumission : faux, leurre, verrouillé, bon flag et déblocage', async () => {
  const call = client(server.base);
  await call('/qg/api/register', { method: 'POST', body: { name: 'Flocon', password: 'chocolat123' } });

  const locked = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'traineaux', flag: TEST_ENV.FLAG_TRAINEAUX } });
  assert.equal(locked.status, 403);

  const wrong = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'lettre', flag: 'ALUS{NON}' } });
  assert.equal(wrong.data.result, 'wrong');
  const decoy = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'lettre', flag: 'ALUS{HAHA_N1CE_TRY}' } });
  assert.equal(decoy.data.result, 'decoy');

  const good = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'lettre', flag: ` ${TEST_ENV.FLAG_LETTRE} ` } });
  assert.equal(good.data.result, 'correct');
  const already = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'lettre', flag: TEST_ENV.FLAG_LETTRE } });
  assert.equal(already.data.result, 'already');

  const me = await call('/qg/api/me');
  assert.equal(me.data.score, 100);
  assert.equal(me.data.acts.find((a) => a.id === 'acte1').open, true);
  assert.ok(me.data.badges.some((b) => b.id === 'premier-sang'));

  const board = await call('/qg/api/scoreboard');
  assert.equal(board.data[0].name, 'Flocon');
});

test('indices : dans l’ordre, et payants', async () => {
  const call = client(server.base);
  await call('/qg/api/register', { method: 'POST', body: { name: 'Pistache', password: 'chocolat123' } });
  const skip = await call('/qg/api/hints', { method: 'POST', body: { challenge: 'lettre', index: 1 } });
  assert.equal(skip.status, 409);
  const free = await call('/qg/api/hints', { method: 'POST', body: { challenge: 'lettre', index: 0 } });
  assert.equal(free.status, 200);
  assert.ok(free.data.text.length > 0);
  await call('/qg/api/hints', { method: 'POST', body: { challenge: 'lettre', index: 1 } });
  await call('/qg/api/hints', { method: 'POST', body: { challenge: 'lettre', index: 1 } }); // pas facturé deux fois
  const me = await call('/qg/api/me');
  assert.equal(me.data.score, -10);
  const lettre = me.data.acts[0].challenges[0];
  assert.ok(lettre.hints[1].text);
  assert.equal(lettre.hints[2].text, null);
});

test('limite de soumissions par minute', async () => {
  const call = client(server.base);
  await call('/qg/api/register', { method: 'POST', body: { name: 'Bourrin', password: 'chocolat123' } });
  let last;
  for (let i = 0; i < 11; i += 1) {
    last = await call('/qg/api/submit', { method: 'POST', body: { challenge: 'lettre', flag: `ALUS{ESSAI_${i}}` } });
  }
  assert.equal(last.status, 429);
});

test('les pages publiques ne contiennent aucun flag en clair', async () => {
  const call = client(server.base);
  for (const path of ['/', '/qg.html', '/traineaux.html', '/lutins.html', '/dreamteam.html', '/js/traineaux.js']) {
    const res = await call(path);
    assert.equal(res.status, 200, path);
    assert.ok(!String(res.data).includes('ALUS{TEST_'), path);
  }
  assert.equal((await call('/nulle-part')).status, 404);
  assert.equal((await call('/api/nulle-part')).status, 404);
});
