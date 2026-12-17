'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS solves (
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  challenge_id TEXT NOT NULL,
  solved_at INTEGER NOT NULL,
  PRIMARY KEY (agent_id, challenge_id)
);
CREATE TABLE IF NOT EXISTS hints (
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  challenge_id TEXT NOT NULL,
  hint_index INTEGER NOT NULL,
  unlocked_at INTEGER NOT NULL,
  PRIMARY KEY (agent_id, challenge_id, hint_index)
);
CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  challenge_id TEXT NOT NULL,
  outcome TEXT NOT NULL,
  at INTEGER NOT NULL
);
`;

function openDb(file) {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

module.exports = { openDb };
