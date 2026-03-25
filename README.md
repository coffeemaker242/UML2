# TaskFlow — Gestion de travail de groupe

Application de gestion de tâches type Trello avec groupes, membres et emploi du temps.

## Stack technique

- **Frontend** : React 18 + Vite + TailwindCSS + shadcn/ui
- **Backend** : Node.js + Express + JWT
- **Base de données** : PostgreSQL 15
- **DevOps** : Docker + Docker Compose

## Prérequis

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé et lancé
- [Node.js 18+](https://nodejs.org/) (pour dev sans Docker)

## Lancement rapide (Docker)

```bash
# 1. Cloner / extraire le projet
cd taskflow

# 2. Lancer tous les services
docker-compose up --build

# 3. Accéder à l'application
# Frontend : http://localhost:5173
# API      : http://localhost:3001
# DB       : localhost:5432
```

## Lancement sans Docker (dev)

```bash
# Terminal 1 — Base de données (besoin de PostgreSQL installé)
# Créer la DB et exécuter backend/db/init.sql

# Terminal 2 — Backend
cd backend
npm install
cp .env.example .env   # puis éditer .env
npm run dev

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev
```

## Comptes de test

Après lancement, créer un compte via `POST /api/auth/register` ou utiliser la page de login.

Compte admin par défaut (créé par init.sql) :
- Email : `admin@taskflow.com`
- Mot de passe : `Admin1234!`

## Structure du projet

```
taskflow/
├── docker-compose.yml
├── frontend/               # React + Vite
│   ├── src/
│   │   ├── pages/          # Dashboard, Board, Groups, Schedule, Login
│   │   ├── components/     # Layout, Board, Groups
│   │   ├── lib/            # API client, auth context, query client
│   │   └── App.jsx
│   ├── Dockerfile
│   └── package.json
├── backend/                # Express API REST
│   ├── routes/             # auth, groups, tasks, members
│   ├── middleware/         # auth JWT
│   ├── db/
│   │   └── init.sql        # Schéma PostgreSQL
│   ├── server.js
│   ├── Dockerfile
│   └── package.json
└── README.md
```

## API Endpoints

### Auth
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | /api/auth/register | Créer un compte |
| POST | /api/auth/login | Connexion |
| GET | /api/auth/me | Profil utilisateur |

### Groupes
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/groups | Mes groupes |
| POST | /api/groups | Créer un groupe |
| DELETE | /api/groups/:id | Supprimer un groupe |

### Membres
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/groups/:id/members | Membres d'un groupe |
| POST | /api/groups/:id/members | Ajouter un membre |
| DELETE | /api/groups/:id/members/:memberId | Retirer un membre |

### Tâches
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/groups/:id/tasks | Tâches d'un groupe |
| POST | /api/groups/:id/tasks | Créer une tâche |
| PUT | /api/tasks/:id | Modifier une tâche |
| DELETE | /api/tasks/:id | Supprimer une tâche |
| GET | /api/tasks/mine | Toutes mes tâches |