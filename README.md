# HR Dashboard

[![CI](https://github.com/prosperpaul/hr-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/prosperpaul/hr-dashboard/actions/workflows/ci.yml)

An HR tool for a small company: the HR team manages people, leave, attendance, reviews, hiring and payroll, and every employee gets a self-service view of their own records.

**Live demo:** [hr-dashboard-six-nu.vercel.app](https://hr-dashboard-six-nu.vercel.app/) — pick a role on the login page and you're in with one click. Sample data resets every night.

![The HR overview: headcount trend, key numbers and what needs attention](docs/screenshots/overview-hr.png)

## Try each role

What you can see and do depends on who you are, and the server enforces it on every request — not just the UI.

| Role | Sees and does |
| --- | --- |
| **Admin** | Everything, including login accounts and roles |
| **HR** | Employees, departments, payroll and salaries, recruiting, all leave and attendance |
| **Manager** | Approves leave, writes performance reviews, runs hiring — no salaries |
| **Employee** | Only their own data: request leave, clock in/out, read and acknowledge reviews, view finalized payslips |

Log in as the Employee and the Recruitment and User accounts pages don't even appear in the menu; open them by URL and you get an access-denied page with no data loaded.

![The Employee's leave page: only their own requests and allowance](docs/screenshots/employee-leave.png)

## Features

- **People** — employee directory with search, filters and bulk actions; profile pages; departments with headcount trends
- **Leave** — requests, approval queue, team calendar, yearly allowance balances
- **Attendance** — clock in/out, late detection, daily roster
- **Performance** — draft → shared → acknowledged review flow
- **Recruitment** — job postings and a candidate pipeline
- **Payroll** — salaries, monthly pay runs, payslips (snapshotted so history never changes)
- Mobile-first design with a phone tab bar, light/dark themes and keyboard/screen-reader support

<img src="docs/screenshots/mobile-overview.png" alt="The overview on a phone, with the bottom tab bar" width="300">

## Built with

Next.js 16 (App Router, Server Components, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · Prisma 6 · PostgreSQL (Supabase) · Auth.js v5 · Recharts · Vitest · GitHub Actions · Vercel

## Engineering decisions

**Authorization lives on the server.** Every server action re-checks the caller's role before touching the database — hiding a button is UX, not security. All rules come from one file ([`src/lib/permissions.ts`](src/lib/permissions.ts)) that both the server and the UI import, so they can't disagree. Self-service actions never trust an employee id sent by the browser; they look up the caller's own record and act on that.

**Sessions can't outlive a role change.** Sessions are signed cookies (JWT), which normally "remember" the role from login time. The role is re-read from the database on every request, so demoting or deleting a user takes effect immediately. The route-protection layer uses a separate lightweight config with no database access, so page navigation stays fast.

**Login is rate-limited — by IP, not by account.** Too many failed logins from one IP (5 for one email, or 30 overall, in 15 minutes) blocks further attempts. Counting per account would let anyone lock a real user out just by typing wrong passwords. Failures are stored in Postgres rather than memory, because serverless instances don't share memory.

**Errors users should see are returned, not thrown.** In production, Next.js strips the message from errors thrown in server actions (to avoid leaking internals), which silently turned every friendly validation message into a generic error. Actions now return expected errors as values (`{ ok: false, error }`) and only re-throw unexpected ones, which stay hidden. A test fails if any component calls an action without handling its result.

**Security headers.** A Content-Security-Policy that only allows the app's own origin, clickjacking protection, HSTS, and no camera/microphone/location access ([`next.config.ts`](next.config.ts)).

**A public demo that can't be broken.** Demo mode is switched on only by an environment variable on the demo deployment, so a real deployment is safe by default. The shared demo accounts can add, edit and approve, but can't delete data, change passwords or manage logins — so one visitor can't wreck the app for the next. A nightly cron job (protected by a secret) restores fresh sample data.

**Data integrity.** Inputs are validated on the server against fixed lists (roles, statuses, leave types), references are checked before writes, and multi-step writes like generating a pay run use a database transaction so they never half-complete.

## Tests and CI

```bash
pnpm test
```

30 tests run in a few seconds with a fake database and session, covering every role against every permission, server actions refusing what they should (without writing to the database), the login limit, and the demo protection. GitHub Actions runs type-checking, linting and the tests on every push.

## Running it locally

You need Node.js 22+, [pnpm](https://pnpm.io), and a PostgreSQL database (a free [Supabase](https://supabase.com) project works).

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Create a `.env` file:
   ```bash
   DATABASE_URL="postgresql://…"   # pooled connection, used by the app
   DIRECT_URL="postgresql://…"     # direct connection, used for migrations
   AUTH_SECRET="…"                 # generate with: npx auth secret
   NEXT_PUBLIC_DEMO_MODE="true"    # optional: one-click demo logins
   ```
3. Create the tables and load sample data (⚠ the seed wipes existing HR data — use an empty database):
   ```bash
   pnpm exec prisma migrate deploy
   pnpm exec tsx prisma/seed-demo.ts
   ```
4. Start the app and open [http://localhost:3000](http://localhost:3000):
   ```bash
   pnpm dev
   ```

Demo logins: `admin@`, `hr@`, `manager@` and `employee@hrdashboard.com`, password `password123`.

### Deploying

The app is deployed on Vercel. Set the same environment variables there, plus `CRON_SECRET` for the nightly demo reset ([`vercel.json`](vercel.json)). The build doesn't run migrations, so apply new ones with `prisma migrate deploy` before deploying code that needs them.
