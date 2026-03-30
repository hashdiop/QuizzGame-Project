# Spécification technique – Backend Application Quiz

## 1. Stack technique

| Composant | Choix |
|-----------|--------|
| Runtime | Node.js (LTS) |
| Framework HTTP | Express |
| Base de données | MongoDB |
| ODM | Mongoose |
| Authentification | JWT (jsonwebtoken) |
| Hash mots de passe | bcryptjs |
| Validation des entrées | Joi ou express-validator |
| Variables d'environnement | dotenv |
| Génération tokens lien | crypto (module Node.js) |
| Upload fichiers | multer |
| Lecture CSV | csv-parse |
| Lecture Excel | xlsx (SheetJS) |

---

## 2. Structure du projet backend

Le backend est à la racine du répertoire Quizz ; le frontend dans `frontend/`.

```
Quizz/
├── package.json
├── .env.example
├── server.js
├── config/, models/, routes/, controllers/, middleware/, utils/
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
```

---

## 3. Modèles de données (Mongoose)

- **User** : email, password (hash), role (admin | creator), status (pending | approved | rejected), approvedAt, rejectedReason.
- **Quiz** : title, description, creator, status (draft | published), availableFrom, availableUntil, timestamps.
- **Question** : quiz, order, text, type (single | multiple | boolean | **text**), options (text, isCorrect). Pour type `text`, les options stockent les réponses acceptées.
- **QuizParticipant** : quiz, email, timestamps.
- **QuizLink** : quiz, participantEmail, token, used, usedAt, expiresAt, timestamps.
- **QuizAttempt** : quizLink, **answers** (questionId, chosenOptionIndices, booleanValue, **textValue**), score, maxScore, timestamps.
- **ContactGroup** : creator, name. **Contact** : creator, email, group (ref ContactGroup).

---

## 4. API REST

Base URL : `/api`. Authentification par header : `Authorization: Bearer <jwt>` sauf pour les routes publiques et `/api/play/:token`.

- Auth : POST /auth/register, POST /auth/login, GET /auth/me
- Users (admin) : GET /users, PATCH /users/:id/approve, PATCH /users/:id/reject
- Quizzes : GET/POST /quizzes, GET/PATCH/DELETE /quizzes/:id, **GET /quizzes/:id/stats**
- Questions : GET/POST /quizzes/:quizId/questions, PATCH/DELETE /questions/:id
- Participants : GET /quizzes/:quizId/participants, POST (add one), POST /bulk, POST **/import-from-address-book**, PATCH/DELETE /:participantId, POST /:participantId/generate-link, POST /generate-all
- Links : GET /quizzes/:quizId/links, PATCH /quizzes/:quizId/links/:linkId/regenerate, DELETE /quizzes/:quizId/links/:linkId
- Play : GET /play/:token, POST /play/:token/submit
- Attempts : GET /quizzes/:quizId/attempts, GET /attempts/:id (retourne attempt + questions pour détail évaluation)
- Contact groups : GET/POST /contact-groups, PATCH/DELETE /contact-groups/:id
- Contacts : GET /contacts (?groupId=), POST /contacts, POST /contacts/bulk, PATCH/DELETE /contacts/:id

---

## 5. Frontend

- **Stack** : React, React Router, Vite. Styles : Tailwind CSS (classes utilitaires, thème primary/accent).
- **Pages** : Login, Register, Dashboard (Vue d'ensemble, Mes quiz avec filtre Publiés/Brouillons et tri par date de création), Quiz (création/édition), Questions (dont type Réponse saisissable), QuizDetail, QuizLinks (Participants / Liens, import depuis carnet, sélection multiple Supprimer / Générer lien), QuizAttempts (liste + détail évaluation), AddressBook (groupes, contacts, filtre par groupe, sélection multiple Modifier le groupe), AdminUsers.
- **API client** : `api()`, auth, users, quizzes (dont `stats(id)`), questions, addressBook (groups, contacts), participants (list, addOne, addBulk, importFromAddressBook, update, remove, generateLink, generateAll), links, attempts (list, get), play.

---

*Document de référence. Version 1.1. Détails complets dans les fichiers du projet.*
