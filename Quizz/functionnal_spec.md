# Spécification fonctionnelle – Application Quiz

## 1. Vue d’ensemble

Application permettant à des **créateurs** d’élaborer des quiz, de les rendre disponibles à une date donnée (optionnel), et de les partager via un **lien à usage unique** (associé à un email) pour que des **participants** puissent les passer. Un **administrateur** valide les comptes créateurs et assure la gouvernance.

---

## 2. Acteurs

| Acteur | Description |
|--------|-------------|
| **Administrateur** | Gère la plateforme : validation des comptes créateurs, vue d’ensemble, modération. |
| **Créateur de quiz** | S’inscrit, crée des quiz et des questions, génère des liens de passage, consulte les résultats. |
| **Participant** | Reçoit un lien unique par email et passe le quiz (sans compte utilisateur). |

---

## 3. Règles de gestion principales

### 3.1 Comptes créateurs

- Tout nouvel inscrit en tant que créateur a un statut **« En attente »**.
- Seul un **administrateur** peut **approuver** ou **rejeter** un compte.
- Un créateur **ne peut pas** créer de quiz tant que son compte n’est pas **approuvé**.
- En cas de rejet, un motif peut être renseigné (optionnel, pour information du créateur).

### 3.2 Quiz

- Un quiz appartient à un seul créateur.
- Un quiz peut être en **brouillon** ou **publié**.
- Le créateur peut définir une **date de début** et une **date de fin** de disponibilité (optionnel).
  - Si une date de début est définie : le quiz n’est pas accessible avant cette date.
  - Si une date de fin est définie : le quiz n’est plus accessible après cette date.
- Seul le créateur (ou l’admin) peut modifier ou supprimer ses quiz.

### 3.3 Questions

- Les questions sont rattachées à un quiz.
- Chaque question a un ordre d’affichage, un libellé, un **type** et des options ou réponses acceptées : **Une seule réponse** (QCM), **Plusieurs réponses**, **Vrai / Faux**, **Réponse saisissable** (réponses acceptées, comparaison insensible à la casse).
- La création des questions se fait **après** la création du quiz (flux en deux étapes).

### 3.4 Liens de passage (participants)

- Un lien est **généré par le créateur** en renseignant l’**email du participant**.
- Un lien est **unique** : il est associé à un quiz et à un email donné.
- Un lien est **à usage unique** : une fois le quiz soumis, le lien ne peut plus être utilisé.
- Optionnel : date d’expiration du lien (au-delà de laquelle le lien ne fonctionne plus).
- Le participant accède au quiz **uniquement via ce lien** (pas de compte requis).

**Partage des liens : trois modalités**

- **Individuel** : le créateur saisit un email, le système génère un lien ; le créateur copie ou envoie l’URL au participant.
- **En masse** : le créateur fournit une **liste d’emails** via un **fichier** :
  - **Formats acceptés** : CSV ou Excel (.xlsx).
  - **Contenu attendu** : au moins une colonne contenant l’email des participants (ex. colonne « email » ou « Email »). Les autres colonnes sont ignorées.
  - **Traitement** : le système extrait les emails, supprime les doublons et les lignes invalides, puis génère **un lien unique par email valide**.
  - **Résultat** : le créateur reçoit la liste des liens générés (affichage + export en CSV) et peut voir les lignes ignorées (doublons, emails invalides) pour correction éventuelle.
  - **Limite de volume** : nombre maximum d’emails par fichier (ex. 500) pour éviter les abus et les timeouts.
  - **Doublons** : un même email dans le fichier ne génère qu’un seul lien ; les doublons sont signalés dans le résumé.
  - **Email déjà lié** : si un lien existe déjà pour cet email sur ce quiz (créé auparavant), le système ignore cet email et le signale dans le rapport (pas de nouveau lien généré).
- **Depuis le carnet d'adresses** : le créateur ouvre une modale « Depuis le carnet », filtre éventuellement par **groupe** de contacts, coche les contacts à ajouter (avec possibilité de tout sélectionner / tout désélectionner), puis valide ; les emails sélectionnés sont ajoutés comme participants au quiz. Il peut ensuite générer les liens (individuellement ou en masse). Une **sélection multiple** sur la liste des participants permet d'effectuer les actions **Supprimer** ou **Générer un lien** sur plusieurs participants à la fois.

### 3.5 Carnet d'adresses (créateur)

- Chaque créateur dispose d'un **carnet d'adresses** personnel (contacts et groupes).
- **Groupes** : le créateur peut créer, modifier et supprimer des groupes (ex. « Formation 2024 », « Clients »). Chaque groupe a un nom.
- **Contacts** : le créateur peut ajouter des contacts (email) un par un, par **import CSV/Excel** (avec affectation optionnelle à un groupe), ou en important depuis un groupe existant. Chaque contact peut être affecté à **un groupe** (ou sans groupe). Le créateur peut modifier l'email ou le groupe d'un contact, ou le supprimer.
- **Vue et filtres** : la liste des contacts peut être filtrée par **Tous** ou par **groupe** (onglets ou boutons à côté de la liste). Une recherche par email est disponible.
- **Sélection multiple** : un mode « Sélectionner plusieurs » permet de cocher plusieurs contacts et d'appliquer l'action **Modifier le groupe** en masse (choix du groupe puis application).

### 3.6 Passage du quiz et résultats

- Le participant consulte les questions (QCM, vrai/faux, ou **champ de saisie** pour les questions « réponse saisissable ») et soumet **une seule fois** ses réponses.
- Après soumission : enregistrement des **réponses détaillées** (indices d'options, valeur booléenne ou texte), calcul du score, lien marqué comme utilisé.
- Les réponses et le score ne sont **pas modifiables** après soumission.
- Le créateur peut consulter la liste des tentatives (participant, score, date) et ouvrir le **détail d'une évaluation** : pour chaque question, affichage de la réponse du participant et indication **Correct** / **Incorrect**.
- Optionnel (configuration SMTP) : envoi d'un email au participant avec son score, et notification au créateur (participant + score) après chaque tentative.

---

## 4. Cas d’usage et parcours

### 4.1 Inscription d’un créateur

1. Le futur créateur accède à la page d’inscription.
2. Il renseigne son email et un mot de passe (avec confirmation).
3. Le système crée le compte avec le rôle « créateur » et le statut « En attente ».
4. Un message confirme l’inscription et indique que l’accès aux fonctionnalités de création sera possible après validation par un administrateur.

### 4.2 Validation d’un compte créateur (admin)

1. L’administrateur consulte la liste des comptes en attente.
2. Pour chaque compte, il peut :
   - **Approuver** : le statut passe à « Approuvé », le créateur peut se connecter et créer des quiz.
   - **Rejeter** : le statut passe à « Rejeté », avec possibilité de renseigner un motif (affiché ou envoyé au créateur selon implémentation).

### 4.3 Connexion

1. Un utilisateur (admin ou créateur) saisit email et mot de passe.
2. Le système vérifie les identifiants et le statut du compte (pour un créateur : rejeté = message explicite, en attente = message « Compte en cours de validation »).
3. En cas de succès, une session (JWT) est délivrée et l’utilisateur est redirigé vers son tableau de bord.

### 4.4 Création d’un quiz (créateur approuvé)

1. Le créateur crée un nouveau quiz : titre, description, statut (brouillon/publié).
2. Il peut optionnellement renseigner une **date de début** et une **date de fin** de disponibilité.
3. Le quiz est enregistré. L’étape suivante est l’ajout des questions.

### 4.5 Création des questions d’un quiz

1. Le créateur ouvre le quiz concerné et accède à la gestion des questions.
2. Il ajoute des questions une par une (ou par lot selon l’interface) : texte, type, options, bonne(s) réponse(s), ordre.
3. Il peut modifier l’ordre, modifier ou supprimer des questions tant que le quiz n’a pas été utilisé (ou selon les règles métier définies).

### 4.6 Génération d’un lien de passage (individuel)

1. Le créateur sélectionne un quiz (publié et, si dates définies, dans la plage de disponibilité).
2. Il saisit l’**email du participant** et optionnellement une **date d’expiration** du lien.
3. Le système génère un lien unique (URL contenant un token).
4. Le créateur copie ou envoie ce lien au participant (hors périmètre : envoi email automatique par la plateforme).

### 4.6 bis Génération de liens en masse via fichier (CSV ou Excel)

1. Le créateur sélectionne un quiz (publié et, si dates définies, dans la plage de disponibilité).
2. Il choisit « Partager en masse » et **téléverse un fichier** CSV ou Excel (.xlsx).
3. Optionnel : il renseigne une **date d’expiration** commune pour tous les liens.
4. Le système :
   - lit le fichier et identifie la colonne des emails (par nom de colonne, ex. « email », « Email », « E-mail », ou première colonne) ;
   - valide chaque email (format) et supprime les doublons ;
   - pour chaque email valide, vérifie qu’aucun lien n’existe déjà pour ce quiz + email ; sinon ignore et signale ;
   - génère un lien à usage unique pour chaque email valide retenu ;
   - ignore les lignes sans email valide.
5. Le créateur reçoit :
   - le **nombre de liens créés** ;
   - un **résumé des rejets** (nombre de doublons, nombre d’emails invalides, nombre déjà liés, éventuellement exemples) ;
   - la **liste des liens** (email + URL) : affichage à l’écran et **téléchargement en CSV** (colonnes : email, lien, date d’expiration si définie).
6. Le créateur partage ensuite les liens manuellement (ou via un envoi d’email hors périmètre v1).

**Règles complémentaires**

- Limite de volume : ex. 500 emails par fichier (au-delà : message d’erreur).
- Encodage CSV recommandé : UTF-8.

### 4.7 Passage du quiz par le participant

1. Le participant ouvre le lien reçu.
2. Le système vérifie : token valide, lien non utilisé, non expiré (si défini), et plage de disponibilité du quiz (dates de début/fin).
3. Si tout est valide : affichage du quiz (titre, description) et des questions. Le participant répond puis soumet.
4. Si une condition échoue : message explicite (ex. « Lien déjà utilisé », « Quiz disponible à partir du … », « Lien expiré »).
5. Après soumission : affichage du score (et éventuellement du détail des bonnes réponses selon règles). Le lien est marqué comme utilisé.

### 4.8 Consultation des résultats (créateur)

1. Le créateur accède à la liste de ses quiz puis choisit un quiz.
2. Il peut consulter la liste des tentatives : participant (email), date, score, et détail des réponses si l’interface le prévoit.

### 4.8 bis Tableau de bord (créateur)

1. Après connexion, le créateur est redirigé vers le tableau de bord (onglets **Vue d'ensemble** | **Mes quiz**).
2. **Vue d'ensemble** : indicateurs (quiz au total, publiés, brouillons) et **Accès rapide** : les 5 premiers quiz sous forme de boutons-cartes (titre, badge Publié/Brouillon), plus un bouton « Voir tous les quiz » pour basculer sur l'onglet Mes quiz.
3. **Mes quiz** : liste des quiz triée par **date de création** (plus récent en premier), avec filtre **Tous / Publiés / Brouillons**. Actions par quiz : Questions, Liens, Résultats, Modifier.

### 4.9 Administration (admin)

1. Gestion des comptes créateurs : liste, filtres (en attente / approuvés / rejetés), actions approuver / rejeter.
2. Vue éventuelle sur tous les quiz et tentatives (audit, modération).

---

## 5. Récapitulatif des règles de bonne gestion

| Règle | Description |
|-------|-------------|
| Validation des comptes | Aucun créateur ne peut créer de quiz avant approbation par un admin. |
| Un lien = un email, un usage | Chaque lien est lié à un email et ne peut servir qu’une seule fois. |
| Partage individuel et en masse | Liens générés un par un (saisie email) ou en masse via fichier CSV/Excel. |
| Disponibilité par dates | Les quiz peuvent être restreints à une plage de dates (début/fin). |
| Immuabilité des tentatives | Une fois le quiz soumis, les réponses et le score ne sont pas modifiables. |
| Droits d’accès | Un créateur ne gère que ses propres quiz ; l’admin a une vue globale et les droits de validation. |

---

## 6. Hors périmètre (v1)

- Envoi automatique d’email au participant avec le lien (le partage du lien reste manuel).
- Compte participant (inscription / connexion pour passer un quiz).
- Éditions de quiz déjà ouverts par des liens (règles à définir en v2 si besoin).
- Statistiques avancées (graphiques, exports).
- Application mobile dédiée.

---

*Document de référence pour la phase d’implémentation. Version 1.1.*
