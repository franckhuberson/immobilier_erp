# Immobilier ERP

Structure de base d'un ERP immobilier avec une API Express/Prisma et une interface React/Vite.

## Demarrage

1. Lancer PostgreSQL avec `docker compose up -d database`.
2. Installer les dependances dans `backend` et `frontend` avec `npm install`.
3. Configurer `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `backend/.env`.
4. Synchroniser le schema depuis la base existante avec `npx prisma db pull --schema src/prisma/schema.prisma` depuis `backend`.
5. Generer le client avec `npm run prisma:generate` depuis `backend`.
6. Appliquer les migrations validees avec `npm run prisma:migrate` depuis `backend`.
7. Creer le compte initial avec `npm run seed` depuis `backend` si necessaire.
8. Lancer l'API avec `npm run dev` et le frontend avec `npm run dev`.

## Compte local

Le seed cree par defaut `admin@immobilier.local` avec le mot de passe `Admin123!`.
Changez ces valeurs avant toute utilisation reelle.

## Etat actuel

Le socle couvre l'authentification JWT, les roles, les biens, proprietaires, locataires,
clients, contrats, encaissements manuels et la generation d'ecritures comptables.
Apres configuration SMTP, un recu de paiement est automatiquement envoye par email
au locataire ou au client qui possede une adresse email. L'envoi manuel est disponible
via `POST /api/notifications/email` avec `{ "to", "subject", "text" }`.
Les integrations WhatsApp Business, email transactionnel et signature electronique
necessitent encore les comptes et prestataires choisis par l'entreprise.

La base PostgreSQL existante a ete initialisee avec une migration de reference dans
`src/prisma/migrations/20260813000000_init`. Les futures evolutions doivent passer par
des migrations Prisma validees et sauvegardees avant application.
