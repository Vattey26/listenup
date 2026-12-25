# ListenUp

ListenUp is an Internet Programming course prototype for teenagers to find support providers and chat in writing with approved volunteers. It uses fictional demo data, is not a crisis service, and is not deployed publicly.

## Run locally

Requires Node.js 22.18 or newer and Docker.

1. Start PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

2. Create `api/.env` with local development values:

   ```dotenv
   DATABASE_URL=postgresql://listenup:listenup_dev@localhost:5432/listenup
   JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
   ```

3. Set up and start the API:

   ```bash
   cd api
   npm install
   npm exec -- prisma generate
   npx prisma db push
   npm run prisma:seed
   npm run start:dev
   ```

4. In a second terminal, start the web app:

   ```bash
   cd web
   npm install
   npm run dev
   ```

Open `http://localhost:5173`. The API listens at `http://localhost:3000`; interactive API documentation is available at `http://localhost:3000/docs`.

All seed accounts use the fake password `Passw0rd!`:

| Role | Username |
|---|---|
| Member | `member_01` |
| Volunteer (approved) | `volunteer_01` |
| Volunteer (pending approval) | `volunteer_02` |
| Admin | `admin_01` |

Seed helpline numbers are placeholders, not real services.

## M4 behavior

- Provider search combines name, province, language, service type, free-only, and delivery filters, with 10 results per page.
- Chat, queue updates, and volunteer assignment use REST polling every five seconds; this prototype does not use WebSockets.
- Participants can end or report a chat. Admins can review report metadata but cannot read chat transcripts.
- The Urgent help page is public and includes a built-in placeholder list if the API is unavailable.

## Checks

```bash
cd api
npm test
npm run test:e2e
npm run build
npm run lint
```

```bash
cd web
npm run test:unit -- --run
npm run build
npm exec -- oxlint src -D correctness
npm exec -- eslint src
```

## Important limits

ListenUp does not diagnose, provide therapy, or replace emergency services. It is a course prototype with fake data only; do not enter real personal or crisis information.
