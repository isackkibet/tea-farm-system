# TeaLink

Tea-farming management and marketplace platform connecting farmers, tea buyers, and tea pluckers — managing tea quantities, collections, M-PESA payments (Paystack STK Push + farmer payouts), and availability.

## Structure

```
tea-farm-system/
├── web/                  React + Vite + TypeScript + Tailwind CSS
├── server/               Node.js + Express 5 REST API (TypeScript)
├── prisma/
│   ├── schema.prisma     Full database schema (PostgreSQL)
│   ├── migrations/       SQL migrations
│   └── seed.ts           Dev seed data
├── prisma.config.ts      Prisma CLI config (v7)
├── docker-compose.yml    PostgreSQL 16
└── .env                  Environment variables (see .env.example)
```

## Quick Start

```bash
npm install              # install all workspaces
npm run db:up            # start PostgreSQL via Docker
npm run db:migrate       # apply migrations
npm run db:generate      # generate Prisma client
npm run db:seed          # seed demo users

npm run dev:server       # API on http://localhost:4000
npm run dev:web          # Web on http://localhost:5173
```

### Seeded accounts

| Role    | Email                 | Password   |
| ------- | --------------------- | ---------- |
| Admin   | admin@tealink.co.ke   | Admin123!  |
| Buyer   | isack@tealink.co.ke   | Buyer123!  |
| Farmer  | john@tealink.co.ke    | Farmer123! |
| Plucker | mary@tealink.co.ke    | Plucker123!|

## Payments (Paystack)

Two directions are implemented in `server/src/modules/payments/`:

- **Incoming — M-PESA STK Push** (`POST /api/payments/stk`): creates a payment record, sends a Paystack mobile-money charge, the customer confirms on their phone. Status resolves via webhook or `GET /api/payments/:id/verify`.
- **Outgoing — Farmer payout** (`POST /api/payments/farmer`): buyer pays a tea collection; server recalculates nothing client-side — it uses the collection's stored `grossAmount`, creates/reuses a Paystack transfer recipient for the farmer's M-PESA number, and initiates the transfer.

Every webhook event (`POST /api/payments/webhook`) is HMAC-SHA512 signature-verified against the raw body, logged into `payment_transactions`, and drives payment status transitions. Successful payouts mark the tea collection as paid, write wallet ledger entries, and notify both parties.

**Payment Mode**: All payments are processed via **Paystack M-PESA** (STK Push for incoming, Direct Transfer for outgoing). The system explicitly labels all transactions as "Paystack" in the UI and stores `paymentMode: 'paystack_mpesa'` on collections.

> Set `PAYSTACK_SECRET_KEY` in `.env`. Without it, payment initiation returns HTTP 503 while everything else works.

## Core API

```
POST   /api/auth/register            POST   /api/auth/login         GET /api/auth/me
GET    /api/users/me                 PATCH  /api/users/me
GET    /api/users                    (admin, paginated)
POST   /api/payments/stk             POST   /api/payments/farmer
GET    /api/payments                 GET    /api/payments/:id
GET    /api/payments/:id/verify      POST   /api/payments/webhook
GET    /api/notifications            PATCH  /api/notifications/:id/read
GET    /api/health
```

## Database

19 models covering: users + role profiles (farmer/buyer/plucker), farms, tea collections, tea availability, prices, collection requests, payments + provider transaction log + transfer recipients, plucking jobs & applications, ratings, notifications, wallet ledger, expenses, and audit logs.

## Roadmap

- **Phase 2** — Farmer management: profiles, farms, locations, availability CRUD
- **Phase 3** — Tea collections, kg records, pricing, payment calculations
- **Phase 4** — Payment hardening: receipts, reconciliation, admin investigation views
- **Phase 5** — Marketplace: nearby farmers/collections, plucking jobs, applications, ratings, verification workflows
- **Phase 6** — Maps/routing, SMS/email/push notifications, analytics
- **Phase 7** — React Native + Expo mobile app on the same API
