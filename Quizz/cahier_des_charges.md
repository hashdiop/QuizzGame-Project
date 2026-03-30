# Cahier des charges – Application Quiz

**Projet** : Plateforme de création et de passage de quiz en ligne  
**Version du document** : 1.0  
**Date** : 2025

---

## 1. Contexte et objectifs

### 1.1 Contexte

L’application vise à permettre à des **créateurs** (formateurs, enseignants, entreprises) de concevoir des quiz et de les proposer à des **participants** identifiés par email, via un **lien unique et à usage unique**. Les participants n’ont pas besoin de créer de compte : ils accèdent au quiz uniquement via le lien reçu. Un **administrateur** valide les comptes créateurs et assure la gouvernance de la plateforme.

### 1.2 Objectifs

- Permettre la création de quiz avec différents types de questions (QCM, vrai/faux, réponse saisissable).
- Générer des liens de passage associés à des emails (saisie manuelle, import fichier CSV/Excel, ou import depuis un carnet d’adresses).
- Enregistrer les tentatives, calculer les scores et conserver le détail des réponses pour analyse.
- Offrir au créateur un tableau de bord, des statistiques par quiz et la consultation du détail des évaluations.

---

## 2. Périmètre fonctionnel

### 2.1 Acteurs

| Acteur | Rôle |
|--------|------|
| **Administrateur** | Validation des comptes créateurs (approuver / rejeter), gestion des utilisateurs. |
| **Créateur** | Inscription, création de quiz et de questions, gestion des participants et des liens, consultation des résultats, gestion du carnet d’adresses. |
| **Participant** | Aucun compte ; accès au quiz via un lien unique reçu (email, partage manuel). |

### 2.2 Fonctionnalités principales

#### Gestion des comptes et accès

- Inscription créateur (email, mot de passe) ; statut initial « En attente ».
- Validation par l’administrateur (approuver / rejeter, avec motif optionnel).
- Connexion (admin ou créateur approuvé) ; délivrance d’un JWT ; redirection vers le tableau de bord.

#### Quiz

- Création / modification / suppression de quiz (titre, description, statut brouillon/publié).
- Dates de disponibilité optionnelles (début / fin).
- Liste des quiz avec filtre (Tous / Publiés / Brouillons) et tri par date de création.

#### Questions

- Types : **une seule réponse** (QCM), **plusieurs réponses** (QCM multiple), **Vrai / Faux**, **Réponse saisissable** (réponses acceptées définies par le créateur, comparaison insensible à la casse et aux espaces).
- Ordre d’affichage, options ou liste de réponses acceptées selon le type.

#### Participants et liens

- Ajout de participants par : saisie d’un email, import CSV/Excel (avec option groupe pour le carnet), ou **import depuis le carnet d’adresses** (sélection par groupe, cocher les contacts à ajouter).
- Génération de liens à usage unique (un lien par email). Un lien ne peut servir qu’une seule fois.
- Sélection multiple sur la liste des participants : actions **Supprimer** ou **Générer un lien** en masse.
- Liste des liens avec statut (actif / utilisé), copie du lien, régénération, suppression.

#### Carnet d’adresses (créateur)

- **Groupes** : création, modification, suppression (ex. « Formation 2024 », « Clients »).
- **Contacts** : ajout manuel (email + groupe optionnel), import CSV/Excel (avec groupe optionnel), modification (email, groupe), suppression.
- Filtre d’affichage : Tous ou par groupe (onglets à côté de la liste). Recherche par email.
- **Sélection multiple** : mode « Sélectionner plusieurs » avec action **Modifier le groupe** en masse.

#### Passage du quiz (participant)

- Accès au quiz via l’URL du lien (token). Vérifications : lien valide, non utilisé, non expiré, quiz dans la plage de disponibilité.
- Affichage des questions (choix multiples, vrai/faux, ou champ de saisie pour les réponses saisissables).
- Soumission unique ; enregistrement des réponses, calcul du score, lien marqué comme utilisé.
- Affichage du score à l’écran. Optionnel (SMTP) : envoi du score par email au participant et notification au créateur.

#### Résultats et statistiques (créateur)

- Liste des tentatives par quiz : participant (email), score, date.
- **Détail d’une évaluation** : pour chaque question, réponse du participant et indication Correct / Incorrect.
- **Endpoint stats** par quiz : nombre de participants, liens créés / utilisés, nombre de tentatives, score moyen (pour tableaux de bord ou indicateurs).

#### Tableau de bord (créateur)

- Onglets **Vue d’ensemble** et **Mes quiz**.
- Vue d’ensemble : indicateurs (quiz au total, publiés, brouillons) et **Accès rapide** (boutons-cartes vers les 5 premiers quiz + « Voir tous les quiz »).
- Mes quiz : liste triée par date de création, filtre Tous / Publiés / Brouillons, actions par quiz (Questions, Liens, Résultats, Modifier).

---

## 3. Règles de gestion

- Aucun créateur ne peut créer de quiz avant approbation par un administrateur.
- Un lien = un email, un usage unique.
- Les tentatives sont immuables après soumission.
- Un créateur ne gère que ses propres quiz et son propre carnet d’adresses ; l’administrateur a une vue globale et les droits de validation des comptes.

---

## 4. Périmètre technique (résumé)

- **Backend** : Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, multer, csv-parse, xlsx. Envoi d’emails optionnel (nodemailer, configuration SMTP).
- **Frontend** : React, React Router, Vite, Tailwind CSS.
- **API REST** : base `/api`, authentification Bearer JWT ; routes auth, users, quizzes (dont `GET /quizzes/:id/stats`), questions, participants (dont import-from-address-book), links, attempts, play, contact-groups, contacts.

---

## 5. Livrables

- Application web opérationnelle (frontend + backend).
- Spécification fonctionnelle (`functionnal_spec.md`).
- Spécification technique (`tech_spec.md`).
- Cahier des charges (présent document).

---

## 6. Hors périmètre (v1)

- Envoi automatique du **lien** par email au participant (partage manuel du lien en v1).
- Compte participant (inscription / connexion pour passer un quiz).
- Statistiques avancées (graphiques, exports).
- Application mobile dédiée.

---

*Fin du cahier des charges.*
