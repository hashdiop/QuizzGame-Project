# Quiz Game – MERN

Projet dans **Quizz** avec deux répertoires distincts : **backend** et **frontend**.

## Structure

```
Quizz/
├── backend/          # API Node.js + Express + MongoDB
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/, models/, middleware/, controllers/, routes/, utils/
│   └── ...
├── frontend/         # React + Vite
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
├── functionnal_spec.md
├── tech_spec.md
└── README.md
```

## Prérequis

- Node.js (LTS)
- MongoDB installé et démarré en local (port 27017)

## Backend

```bash
cd Quizz/backend
cp .env.example .env
# Éditer .env : JWT_SECRET, MONGODB_URI=mongodb://localhost:27017/quizgame
npm install
npm run dev
```

API : `http://localhost:5000/api`

## Frontend

```bash
cd Quizz/frontend
npm install
npm run dev
```

Interface : `http://localhost:3000`

## Créer un compte admin

Après avoir démarré le backend et MongoDB, créer un utilisateur admin manuellement en base : rôle `admin`, statut `approved`.

## Spécifications

- `functionnal_spec.md` : spécification fonctionnelle
- `tech_spec.md` : spécification technique backend
