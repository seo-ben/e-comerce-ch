# Supermade Backend API (NestJS + Prisma + PostgreSQL + Redis)

API REST complète et prête pour la production pour la boutique streetwear **Supermade**.

## Architecture des modules

```
backend/
├── prisma/
│   ├── schema.prisma      # Modèle complet PostgreSQL (25+ tables, index, contraintes)
│   └── seed.ts            # Catégories, 60 produits, slides, marquee, promos, admin/client
├── src/
│   ├── auth/              # JWT access + refresh httpOnly, argon2, rate limit, RGPD
│   ├── users/             # Adresses CRUD + export RGPD (/me/export)
│   ├── catalog/           # /home, /categories, /products, /collections, /search/suggestions, avis
│   ├── cart/              # Panier invité/connecté, fusion, /cart/summary (source unique de vérité)
│   ├── promo/             # Validation des codes promo (dates, limites, catégories, 1ère commande)
│   ├── wishlist/          # Favoris + fusion invité
│   ├── checkout/          # Checkout, buy-now, réservation atomique du stock, webhook Stripe
│   ├── orders/            # Commandes, suivi public, retours 14j, facture PDF
│   ├── payments/          # Stripe PaymentIntent + remboursements + vérification signature
│   ├── giftcards/         # Achat & solde cartes cadeaux
│   ├── loyalty/           # Club des membres (points & paliers)
│   ├── tombola/           # Campagnes & tickets
│   ├── cms/               # Pages éditoriales, FAQ, contact, newsletter, config publique
│   ├── admin/             # CRUD catalogue, stock, commandes, remboursements, CSV, audit logs
│   ├── uploads/           # URLs signées S3/Cloudinary
│   ├── jobs/              # Libération réservations expirées & nettoyage tokens
│   ├── mail/              # Templates Handlebars FR/EN (Nodemailer)
│   └── redis/             # Cache Redis avec repli mémoire
├── test/                  # Tests E2E (Supertest)
├── docs/                  # Collection Postman
├── docker-compose.yml     # API + Postgres + Redis + Mailhog
└── Dockerfile
```

## Démarrage rapide

```bash
cp .env.example .env
docker compose up -d postgres redis mailhog
npm install
npx prisma generate
npm run migrate
npm run seed
npm run dev
```

- **API :** `http://localhost:3001/api/v1`
- **Swagger / OpenAPI :** `http://localhost:3001/api/docs`
- **Healthcheck :** `http://localhost:3001/health`
- **Mailhog UI :** `http://localhost:8025`

## Scripts

- `npm run build` : compilation TypeScript
- `npm test` : tests unitaires Jest
- `npm run test:e2e` : tests end-to-end Supertest
- `npm run migrate` : exécuter les migrations Prisma
- `npm run seed` : insérer les données de démo (60 produits, catégories, promos, comptes test)
