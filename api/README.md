# ListenUp API

NestJS REST API for the ListenUp course prototype. It uses PostgreSQL through Prisma, JWT authentication, DTO validation, and a consistent JSON error response.

## Local setup

From the repository root, start the database with `docker compose up -d postgres`. Create `api/.env` with:

```dotenv
DATABASE_URL=postgresql://listenup:listenup_dev@localhost:5432/listenup
JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
```

Then switch to the API directory and run:

```bash
cd api
npm install
npm exec -- prisma generate
npx prisma db push
npm run prisma:seed
npm run start:dev
```

The API listens on port 3000 by default. Interactive OpenAPI docs are at `/docs` and the JSON schema at `/docs-json`. Seeded accounts use the fake password `Passw0rd!`; all seed provider and helpline data is fictional.

## Validation

```bash
npm test
npm run test:e2e
npm run build
npm run lint
```

The end-to-end suite uses an in-memory Prisma test double and does not require the database.

## API behavior

See [`../docs/api-contract.md`](../docs/api-contract.md) for routes and role permissions. The provider listing is public, filters only verified entries, combines filters, and returns 10 results per page by default. Conversations and messages are visible only to participants. An admin can review report metadata but cannot read a conversation or its transcript.

Chat messages and volunteer queue state use REST polling every five seconds; there is no WebSocket server in this course prototype.
