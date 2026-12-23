# Dynamis Fitness Club

A web app for a fitness and wellness club: personal training programs, event booking
(nutrition workshops, boot camps, health camps), a BMI check and a staff desk.

Node 22, Express, PostgreSQL 16, React and Vite.

## Run locally

```sh
docker run -d --name dfc-db -p 55432:5432 -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app -e POSTGRES_DB=app postgres:16
cp .env.example .env
npm ci
node --env-file=.env server/migrate.js
npm run build && npm run dev        # http://localhost:3000
```

For live reload of the frontend, also run `npm run dev:web`.

Tests: `npm test`. The API tests run only when `DATABASE_URL` is set.

## Deploy on Coditas Lab

1. Push to GitHub.
2. On https://lab.coditas.net click **New app** and pick this repo.
3. For a staff account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) on the
   app's Variables tab, then deploy again. Each deploy resets that account to this password.

The app is at https://dynamis-fitness-club.coditas.net.

## Before real members use it

- Members have their own email and password accounts. Emails are not verified and there is
  no password reset.
- Publish a privacy notice. The app stores name, email, date of birth, training goals and a
  yes/no health flag.
- Have a qualified trainer review the program rules in `server/plan.js`.
- Replace the sample events and check the hygiene and service claims on the home page.
