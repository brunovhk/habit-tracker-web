# Habit Tracker Web

[![CI](https://github.com/brunovhk/habit-tracker-web/actions/workflows/ci.yml/badge.svg)](https://github.com/brunovhk/habit-tracker-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node.js 24](https://img.shields.io/badge/node-24-339933)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6)

A single-page app for tracking personal habits: create goals, check in once a day, and watch streaks, completion rates and a month calendar grow. It is the web client of [habit-tracker-api](https://github.com/brunovhk/habit-tracker-api).

**TypeScript strict mode, zero `any`.**

![Habit Tracker: build habits that stick](docs/social-preview.png)

## Features

- **Accounts:** register, sign in and sign out. The session survives a page reload.
- **Goals:** create, edit, archive, restore and delete goals, each with its own timezone.
- **Daily check-ins:** one tap to check in or undo. The screen updates at once and rolls back with a clear message if the server refuses.
- **Dashboard:** today's check-ins with a progress bar, a streak next to each goal, four summary numbers and two charts (current against longest streak, and completion rate).
- **Goal page:** current streak, longest streak, completion rate and total check-ins, plus a month calendar you can walk with the arrow keys.
- **Calendar:** every active goal on one month calendar. Each day shows how many goals were done, and picking a day lets you check in (with an optional note), undo, or fill in a day you forgot.
- **History:** a timeline of check-ins with their notes, by day, filtered by goal and month, with an "only with notes" switch.
- **Insights:** how all your goals did together over 1, 3 or 6 months: an activity heatmap, perfect days, completion by weekday and by month, and a ranking of the goals.
- **Achievements:** milestones for streaks, check-ins, consistency and goals, worked out from your stats, with how far each locked one is.
- **Timezone-aware:** "today", streaks and the calendar follow each goal's IANA timezone, so the app agrees with the day the server counts.
- **Offline feedback:** a banner says when the connection drops, and a check-in made offline is sent when it returns.
- **Accessible:** skip link, visible focus, keyboard-only use, screen reader labels, chart data tables, reduced-motion support and WCAG AA contrast.

| Dashboard                                                                                        | Goal page                                                                       |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| ![The dashboard: today's check-ins, a stat strip and two charts](docs/screenshots/dashboard.png) | ![A goal with its streaks and month calendar](docs/screenshots/goal-detail.png) |

| Calendar                                                                         | Insights                                                                                      |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| ![The calendar with every goal and the day panel](docs/screenshots/calendar.png) | ![Insights: heatmap, weekday and monthly charts, goal ranking](docs/screenshots/insights.png) |

| History                                                               | Achievements                                                                             |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![The timeline of check-ins with notes](docs/screenshots/history.png) | ![Achievements with progress towards the locked ones](docs/screenshots/achievements.png) |

| Goals                                            | Sign in                                           |
| ------------------------------------------------ | ------------------------------------------------- |
| ![The list of goals](docs/screenshots/goals.png) | ![The sign-in page](docs/screenshots/sign-in.png) |

On a phone:

<p>
  <img src="docs/screenshots/dashboard-mobile.png" alt="The dashboard on a phone" width="260" />
  <img src="docs/screenshots/calendar-mobile.png" alt="The calendar on a phone" width="260" />
  <img src="docs/screenshots/menu-mobile.png" alt="The navigation menu on a phone" width="260" />
</p>

## Tech stack

| Area             | Tools                                                         |
| ---------------- | ------------------------------------------------------------- |
| Core             | React 19, Vite, TypeScript (strict), React Router, axios      |
| Server state     | TanStack Query                                                |
| Forms            | React Hook Form and Zod                                       |
| UI               | Tailwind CSS 4, lucide-react, Sonner, clsx and tailwind-merge |
| Charts and dates | Recharts, date-fns and `@date-fns/tz`                         |
| Tests            | Vitest, Testing Library, MSW, Playwright                      |
| Quality          | ESLint (strict type-checked rules), Prettier                  |

## Getting started

You need **Node.js 24 or newer** and **Docker** (for the API). The API version must be **2.0.0 or newer**: it sends the refresh token in an `HttpOnly` cookie.

**1. Start the API** (in a checkout of `habit-tracker-api`; its README has the full details):

```bash
cp .env.example .env     # set POSTGRES_PASSWORD, DATABASE_URL, JWT_SECRET and SEED_USER_PASSWORD
docker compose up --build -d
npm ci && npm run db:seed   # optional: a demo account with two months of check-ins
```

The API listens on http://localhost:3000. The demo account is `demo@example.com`, with the password you chose in `SEED_USER_PASSWORD`.

**2. Start the app** (in this folder):

```bash
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173, create an account (or sign in as the demo user), add a goal and check in.

The browser only talks to its own origin: the dev server forwards `/api/*` to the API (`http://localhost:3000` by default; set `API_PROXY_TARGET` to use another address). That is why the API does not need CORS, and the proxy also rewrites the refresh cookie path so the browser sends it back.

### Demo account on the sign-in page

For a public deployment you can offer visitors a ready-made account. Set both variables at build time and the sign-in page shows a **Try the demo** card with a button that fills the form:

```bash
VITE_DEMO_EMAIL=demo@example.com
VITE_DEMO_PASSWORD=<the password given to the seed>
```

Leave them unset and the card is not shown. Because the values end up in the bundle, use only a throwaway account with fictional data (the seed in `habit-tracker-api` creates one), and re-run the seed now and then to reset what visitors changed.

## Deploy

[`deploy/`](deploy/README.md) has a Docker Compose file that runs the database, the API, this app and the demo account, with a step-by-step guide.

## Scripts

| Command                                   | What it does                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm run dev`                             | Starts the dev server on port 5173                                                    |
| `npm run build`                           | Type-checks and builds the app into `dist/`                                           |
| `npm run preview`                         | Serves the production build locally                                                   |
| `npm run lint`                            | Runs ESLint                                                                           |
| `npm run typecheck`                       | Runs the TypeScript compiler without emitting files                                   |
| `npm run format` / `npm run format:check` | Formats the code with Prettier, or only checks it                                     |
| `npm test` / `npm run test:watch`         | Runs the unit and integration tests once, or in watch mode                            |
| `npm run test:coverage`                   | Runs the tests with a coverage report in `coverage/`                                  |
| `npm run test:e2e`                        | Runs the Playwright end-to-end tests                                                  |
| `npm run screenshots`                     | Regenerates the images in `docs/screenshots` and the banner `docs/social-preview.png` |

## Architecture

The code is organised by feature, with a thin shared layer underneath:

```text
src/
  app/        entry, providers (query client, auth, toasts), routes, lazy pages
  core/       HTTP client and interceptors, error normalisation, token store, env validation
  shared/     UI primitives, hooks, date and timezone helpers
  features/   auth, goals, check-ins, stats, dashboard, calendar, history, insights, achievements
  layouts/    the app shell, the mobile drawer and the sign-in layout
e2e/          Playwright tests
scripts/      the README screenshot script
```

- **Server state lives in TanStack Query**, with one key factory per feature. Nothing from the API is copied into local component state.
- **Optimistic check-ins:** `onMutate` updates the cache, `onError` rolls back and shows a toast, `onSettled` refreshes the data. A paused request (offline) is resumed by TanStack Query when the connection is back.
- **Cross-goal views reuse the same cache:** the API lists check-ins per goal and month, so Calendar, History and Insights read them with one query per goal and month, under the same keys as the goal page. A check-in made anywhere updates every view.
- **Forms** use React Hook Form with Zod schemas, and server validation messages are mapped onto their fields.
- **Types come from schemas:** API responses are parsed with Zod, so a malformed payload fails loudly instead of leaking `undefined` into the UI.
- **Code splitting:** every page is a lazy chunk, and the charts (the heaviest dependency) load after the dashboard's numbers. The sign-in page loads about 198 kB of JavaScript (gzip), down from a single 332 kB bundle.
- **Design:** one calm indigo and white style. Inter is served from `public/fonts` (no third-party font host), design tokens live in `src/index.css`, and warm amber is reserved for achievements such as streaks.

## Security

- The **access token lives in memory only**. The **refresh token is an `HttpOnly`, `SameSite` cookie** the page cannot read, and nothing sensitive is written to `localStorage`.
- A `401` triggers a **single-flight silent refresh**: concurrent requests wait for one refresh call and are replayed with the new token, so there are no refresh storms. A failed refresh signs the user out.
- A `429` (rate limit) shows one toast, with the wait time when the API sends `Retry-After`, and is never retried blindly.
- No secrets in the bundle: the `VITE_*` variables are the public API path and, optionally, a public demo account (see below).
- A crashed page falls back to a recoverable screen instead of a blank one.

## Testing

```bash
npm test                  # unit and integration tests (Vitest, Testing Library, MSW)
npm run test:coverage     # the same, with coverage; it fails below the floor in vitest.config.ts
npm run test:e2e          # end-to-end tests (Playwright)
```

- **Unit and integration tests** run in jsdom with the API mocked by MSW. They cover the silent refresh and concurrent `401`s, the Zod schemas and validation messages, optimistic check-ins and their rollback, the timezone-aware calendar and the streak numbers.
- **End-to-end tests** drive a real browser. Five specs (`auth`, `goals`, `analytics`, `explore`, `smoke`) run against the real API; `a11y.spec.ts` uses a mocked API to check keyboard use, focus handling, the mobile drawer and that no page, including the new ones, scrolls sideways at 360, 768 and 1280 px.
- **The API limits `/auth/*` to 10 requests per minute per address.** Every e2e test registers a user, so start the API used for e2e with a high `AUTH_RATE_LIMIT` (for example `AUTH_RATE_LIMIT=10000` in its `.env`), or run the specs one at a time.
- If the API is not on port 3000, run `API_PROXY_TARGET=http://localhost:3100 npm run test:e2e`. `E2E_PORT` changes the port of the dev server used by Playwright.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

1. **Lint, typecheck and build:** ESLint, `tsc`, Prettier check and the production build.
2. **Unit and integration tests:** the suite with coverage, a coverage summary in the job page, and the full report as an artifact.
3. **End-to-end tests:** checks out `habit-tracker-api` at `v2.0.0`, starts it with PostgreSQL through Docker Compose (throwaway credentials, a high auth rate limit), then runs the Playwright suite. The Playwright report is uploaded as an artifact.

## License

[MIT](LICENSE)
