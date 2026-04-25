# Documentation & Architecture — LMS Portal

Ce document présente une vue d'ensemble de la plateforme LMS (Learning Management System), orientée produit et architecture logicielle, idéale pour une présentation.

## 1. Vue d'Ensemble
LMS Portal est une plateforme d'apprentissage en ligne évolutive. Elle connecte des instructeurs souhaitant partager leur savoir avec des étudiants cherchant à développer de nouvelles compétences, le tout via une interface fluide sécurisée.

## 2. Architecture Globale
L'application repose sur une architecture moderne, découplée en plusieurs micro-services conteneurisés garantissant haute disponibilité et performance.

- **Interface Utilisateur (Frontend) :** Application "Single Page" ("SPA") très réactive. Elle offre des espaces de navigation personnalisés selon le rôle de l'utilisateur (Dashboard Étudiant, Studio Instructeur).
- **Cœur du Système et API (Backend) :** Le cerveau de l'application. Il gère la logique métier complexe, centralise la sécurité (authentification par tokens), et expose une API REST robuste pour communiquer avec l'interface.
- **Stockage des Données (Base de Données relationnelle) :** Permet de stocker de manière structurée et persistante les profils, les cours, les notes et les historiques de progression.
- **Stockage Multimédia (Object Storage) :** Un serveur de fichiers haute capacité (compatible norme S3) utilisé pour héberger le contenu lourd (vidéos de formation, PDF, documents) indépendamment du code de l'application.
- **Traitements en Arrière-plan (Work Queues) :** Un système de tâches asynchrones permettant d'exécuter des processus lourds ou longs (comme le calcul de statistiques ou potentiellement l'encodage de vidéos) sans paralyser ou ralentir l'expérience de l'utilisateur en ligne.

## 3. Technologies Principales
*(Résumé des briques incontournables)*
* **Frontend :** React, TypeScript, Material UI
* **Backend :** Python (Django & Django REST Framework)
* **Bases de données & Cache :** PostgreSQL, Redis
* **Stockage de fichiers :** MinIO (Technologie S3-compatible)
* **Traitements asynchrones :** Celery
* **Infrastructure :** Docker, Nginx

## 4. Fonctionnalités Principales

### 🎓 Côté Étudiants (Apprentissage)
* **Catalogue de Cours :** Exploration de cours classés par thématiques, niveaux de difficulté et catégories.
* **Espace d'Apprentissage (Lecteur) :** Lecteur de cours immersif permettant d'enchaîner vidéos, articles et contenus additionnels fluidement.
* **Suivi de Progression Continu :** Mémorisation automatique de l'avancée dans chaque module ou chapitre. Les étudiants peuvent reprendre exactement là où ils s'étaient arrêtés.
* **Évaluation & Exercices :** Passage de quiz à choix multiples et téléchargement/soumission de devoirs à distance.
* **Résultats et Feedback :** Accès direct à ses notes et capacité à évaluer/commenter un cours pour guider les futurs apprenants.

### 💼 Côté Instructeurs (Enseignement)
* **Studio de Création Intégré :** Interface simplifiée ("Creator Studio") pour construire le plan d'un cours (Modules puis Chapitres).
* **Gestion du Contenu Multimédia :** Téléversement intuitif des supports de cours (vidéos principales, documents annexes PDF, liens web).
* **Conception d'Évaluations :** Outil de création de banques de questions pour les quiz et paramétrage de devoirs structurés.
* **Tableaux de bord Analytiques :** Vues agrégées ("Instructor Analytics") permettant de suivre les ventes, le nombre d'étudiants inscrits, et leurs niveaux de réussite.
* **Diffusion d'Annonces :** Outil de communication pour créer des messages ciblés à l'attention de ses cohortes d'étudiants.

### ⚙️ Fonctionnalités Transverses
* **Authentification et Sécurité :** Processus de connexion chiffré, protection des routes sensibles et gestion fine des habilitations selon le profil (Apprenant vs Professeur).
* **Profil Utilisateur :** Suivi consolidé des préférences ("My Learning"), de l'historique et des éléments de facturation/compte (Settings).

## 5. Administration (Back-Office)

La plateforme dispose d'un panneau d'administration centralisé (fourni par Django Admin) réservé aux super-administrateurs. Ce portail de gestion permet de superviser, modérer et agir sur toutes les données du système en un seul endroit :

- **Gestion des Utilisateurs et Rôles :** Contrôle des accès, modification des profils d'étudiants et d'instructeurs, gestion des mots de passe et statuts d'activation.
- **Modération du Catalogue de Cours :** Accès de bout en bout à l'arborescence des cours (Catégories, Modules, Chapitres, Documents de Ressources) pour valider, rejeter ou modifier le contenu publié par les instructeurs.
- **Suivi Administratif de l'Apprentissage :** Supervision globale des Inscriptions (Enrollments), de la progression (Chapter Progress) et lecture des Avis et Notes laissés par les élèves.
- **Gestion des Évaluations (Devoirs & Quizz) :** Capacité d'auditer les tentatives de Quizz, de vérifier les Questions/Choix paramétrés, et d'accéder aux soumissions de devoirs.
- **Communication Globale :** L'administrateur peut émettre ou modérer des Annonces (qu'elles soient globales pour tous les utilisateurs ou rattachées à un cours).

Cette interface hautement personnalisée offre des filtres, des barres de recherches croisées, et un système d'affichage en listes optimisées pour garantir une administration fluide à grande échelle.
