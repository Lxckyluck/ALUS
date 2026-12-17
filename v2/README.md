# ALUS V2 : Opération Tournée

La suite du CTF de Noël de l'Agence des Lutins Ultra Secrète. Le Père Noël, mal remis de l'imposteur de l'an dernier (et d'un excès de bûche), a besoin des agents pour préparer sa tournée, retrouver son plan et organiser son festin avec un budget serré.

Le CTF suit un prologue, 3 actes et un final. Chaque acte se débloque en terminant le précédent, et les points, indices et badges se gèrent au **QG des agents**.

## État d'avancement

| Étape | Challenges | État |
| --- | --- | --- |
| Prologue | La lettre du Père Noël | Prêt |
| Acte 1 : le grand recrutement | Traîneaux, dossiers des lutins, dream team | Prêt |
| Acte 2 : le plan perdu | Selfie, carte, carnet, plan officiel | À venir |
| Acte 3 : le festin | Courses, salle VIP, avis, festin parfait | À venir |
| Final | Le Grimoire des Actions v2 | À venir |

## Lancer en local

Il faut Node.js 22.13 ou plus récent (la base utilise le module `node:sqlite` intégré).

```bash
cd v2
cp .env.example .env      # puis remplace chaque flag par le vrai
cd app
npm install
npm run local             # lit ../.env, marche aussi sous Windows
```

Le site est sur `http://localhost:3000`.

## Lancer avec Docker

```bash
cd v2
cp .env.example .env      # puis remplace chaque flag par le vrai
docker compose up -d --build
```

La base SQLite (agents, scores, indices) est gardée dans le volume `alus-data`.

## Où sont les flags ?

Nulle part dans ce repo. Chaque flag vient d'une variable d'environnement (voir `.env.example`), et le serveur refuse de démarrer s'il en manque un. Le fichier `.env` et le dossier `solutions/` sont ignorés par git.

## Tests

```bash
cd v2/app
npm test                 # QG des agents : comptes, flags, indices, déblocage
npm run test:solutions   # résout chaque challenge (nécessite le dossier privé solutions/)
```

## Structure

```
v2/
  docker-compose.yml
  .env.example
  app/
    src/
      app.js           # assemblage Express
      catalog.js       # histoire, points et indices des challenges (sans les flags)
      secrets.js       # chargement des flags depuis l'environnement
      qg/              # QG des agents : comptes, soumission, score, badges
      challenges/      # un fichier par challenge
      views/           # pages générées côté serveur
    public/            # site statique
    test/
  solutions/           # privé, ignoré par git
```
