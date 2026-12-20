# MatForge

MatForge is a training diary for grappling athletes (BJJ, wrestling, judo, sambo). You log training sessions, sparring rounds, and competitions, and the app shows where you win, where you lose, which techniques you finish with, which ones you get caught by, and how this changes over time. The insights come from simple rules with thresholds set in `appsettings.json`, not from machine learning.

Engineering thesis project by Piotr Sarnecki.

---

## What is in the app

- **Training**: a month calendar with sessions. A grappling session has a discipline, format, character, and club, and sparring sessions can hold rounds (result, finishing technique, position). Other activities (strength, conditioning, running, ...) are logged too.
- **Competitions** with their fights (result, method, technique, duration) and the place taken.
- **Dashboard** with four sections for a chosen period: overview (sessions per week, split by kind), sparring (record, win-rate trend, finishes for and against), competitions (record, medals, methods, timeline), and insights (short sentences about strengths, weaknesses, and trends). Insights appear only with enough data in the period (by default 10 sparring rounds or 5 competition fights).
- **Goals** with progress calculated from your data: number of trainings, number of sparring rounds, preparation for a competition, or a manual percentage.
- **Library** of links to technique videos, with the source detected from the URL and a status (saved, watched, practiced, mastered).
- **Body** measurements (weight, height, body fat) with a chart.
- **Profile**: name, clubs, belts per discipline, and deleting the account with all its data.

The UI works on a phone and on a desktop. Each account sees only its own data, and there are no admin accounts.

---

## Running with Docker

You need Git and Docker Desktop (or Docker Engine with Compose). Ports 8080 and 1433 must be free.

```
git clone https://github.com/psarnecki/MatForge.git
cd MatForge
cp .env.example .env
docker compose up --build
```

In PowerShell use `Copy-Item .env.example .env` instead of `cp`. The values in `.env.example` work as they are; change `MSSQL_SA_PASSWORD` if you like (SQL Server needs 8+ characters with an uppercase letter, a lowercase letter, a digit, and a symbol).

`TZ` sets the time zone of the app container, which decides what "today" is on the server: goal progress and state, the end of the demo history, and the "not after today" date checks.

The first build takes a few minutes. When the app is up, open http://localhost:8080. The app applies the database migrations and fills the dictionaries on start, so there is nothing else to run.

- App and API: http://localhost:8080
- Swagger UI: http://localhost:8080/swagger
- Health check: http://localhost:8080/health
- SQL Server: `localhost,1433`, user `sa`, password from `.env`

`docker compose down` stops everything and keeps the data. `docker compose down -v` also deletes the database.

---

## Demo account

With `Seed__DemoData=true` (the default in `.env.example`) the first start creates a demo account:

- Email: `demo@matforge.com`
- Password: `Demo1234!`

It holds 5 years of generated history (about 1,800 sessions, 3,700 rounds, and 26 competitions, one of them upcoming) plus a few goals, library links, and measurements. The history **ends on the day of the first start** and does not move on later starts, so after a few weeks the default "Last 90 days" view gets emptier. To get fresh data ending today, delete the demo account (Profile → Delete account) or run `docker compose down -v`, then start the app again.

You can also register your own account; it starts empty.

---

## Tech stack and why

Most of the stack comes from the thesis concept. The reasons are short versions of the decision log in `docs/spec/00-overview.md` (decision IDs in brackets).

- **ASP.NET Core Web API on .NET 10**: named in the concept, and .NET 10 is the current LTS release (D-19).
- **Entity Framework Core**, used directly from the services: the `DbContext` already works as a repository and unit of work, so a repository layer on top would only add code (D-04).
- **SQL Server 2022** in Docker: named in the concept. I picked 2022 over 2025 because it is the more mature release and the 2025 additions (AI and vector features) are not used here (D-19).
- **ASP.NET Core Identity** with its API endpoints and **cookies**: the least code for register and login, and the browser keeps the cookie, so the frontend never handles tokens (D-03).
- **FluentValidation**: request rules, including the ones that need the database, live in one place and return one error format with field names the form can show (D-35).
- **Mapperly**: mapping code is generated at compile time, and a field nobody mapped breaks the build instead of being lost at runtime (D-37).
- **React with TypeScript, Vite, and React Router**: React is named in the concept, and Vite and React Router are the minimum needed to build and route it (D-15).
- **Recharts**: one of the chart libraries named in the concept. It draws only the line and bar charts, the bar lists are plain CSS (D-15, D-48).
- **Own CSS, no UI library**: the design comes from my own mockups in `docs/design/`, and a component library would mostly be overridden (D-15).
- **oxlint**: the linter that comes with the Vite template, so there is nothing extra to set up (D-34).
- **xUnit, FluentAssertions, Moq**: named in the concept. Moq is used only where a real object is impractical (D-14).
- **Testcontainers**: integration tests run against a real SQL Server in a container, the same image as in Docker Compose, because an in-memory database ignores constraints and SQL Server's comparison rules (D-14).
- **Node's built-in test runner** for the frontend: it runs the TypeScript test files of the pure functions without any test package (D-48).
- **Swagger UI** (`Swashbuckle.AspNetCore.SwaggerUI`) over the OpenAPI document from `Microsoft.AspNetCore.OpenApi`: a page to read and try every endpoint. It is always on, because the app only runs locally.
- **Fontsource** (`@fontsource/barlow`, `@fontsource/barlow-condensed`): the fonts are bundled with the app instead of loaded from a CDN, so the UI looks the same without internet.
- **Docker Compose** with two containers (`db` and `app`): the app serves both the API and the built frontend from one origin, which keeps cookie auth simple without CORS and without an extra web server (D-16).

---

## Architecture

The backend has three projects, matching the three layers from the concept, and the dependencies go one way: `Api → Application → Data`.

- `src/MatForge.Api`: controllers, `Program.cs`, and the plumbing (current user from the cookie, the exception handler, the validation filter). Controllers only translate HTTP to a service call and back.
- `src/MatForge.Application`: the business logic, grouped by feature (`Features/Sessions`, `Features/Competitions`, `Features/Goals`, `Features/Analytics`, ...). A feature folder holds its service with an interface, DTOs, validators, and mapper.
- `src/MatForge.Data`: entities, `AppDbContext`, migrations, and the seeders. Global query filters on the `DbContext` make every query return only the signed-in user's rows.

The analytics are calculated on the server. A service loads the rows it needs with one or a few queries, and static calculators (`Features/Analytics/Calculators`) do the math in memory, so they are unit-tested without a database. Each insight is a small rule class with thresholds from `appsettings.json`, and the API returns insights as a rule code with numbers. The frontend builds the sentences.

The frontend (`frontend/`) is grouped the same way: `src/features/<feature>` for screens and their logic, `src/components` for shared pieces, `src/styles` for the CSS, and every UI text in `src/texts.ts`.

---

## Running from the IDE

For development I run only the database in Docker, the API from Rider, and the frontend with Vite. You need the .NET 10 SDK and Node 24.

1. Create `.env` as above and start the database: `docker compose up db`.
2. Give the API its connection string as a user secret (the password from `.env`), once:

   ```
   dotnet user-secrets set "ConnectionStrings:Default" "Server=localhost,1433;Database=MatForge;User Id=sa;Password=<MSSQL_SA_PASSWORD>;TrustServerCertificate=True" --project src/MatForge.Api
   ```

   In Rider the same is under Tools → .NET User Secrets on `MatForge.Api`. For the demo account add `dotnet user-secrets set "Seed:DemoData" "true" --project src/MatForge.Api`.
3. Run the `http` profile of `MatForge.Api` (http://localhost:5063).
4. Start the frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

   Open http://localhost:5173. Vite forwards `/api` to the API on port 5063.

---

## Tests

```
dotnet test
```

runs the unit and integration tests. Docker must be running, because the integration tests start their own SQL Server container with Testcontainers. The first run pulls the image, so it is slower.

```
cd frontend
npm test
npm run lint
```

| Project | What it tests | Tests | Cases |
|---|---|---:|---:|
| Unit (`tests/MatForge.UnitTests`) | Statistics calculators, insight rules, goal progress, validators, source detection | 142 | 263 |
| Integration (`tests/MatForge.IntegrationTests`) | The API and the database rules on SQL Server: login, isolation, sessions, competitions, goals, analytics, the other modules, seeding | 110 | 122 |
| Frontend (`frontend`) | Pure functions: date ranges, chart data, insight sentences and others | 47 | 47 |
| **Total** | | **299** | **432** |

A parameterized test counts once in Tests and once per data row in Cases. The analytics and the main data are covered fully, the other modules with one test per behavior (D-55).

---

## Endpoints

All endpoints except register and login need the auth cookie. Swagger UI lists every endpoint with its request and response shapes.

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login?useCookies=true`, `POST /api/auth/logout`
- **Profile**: `GET`, `PUT`, `DELETE /api/me`; `PUT /api/me/belts`
- **Dictionaries**: `GET /api/lookups`
- **Clubs**: `GET`, `POST /api/clubs`; `PUT`, `DELETE /api/clubs/{id}`
- **Sessions**: `GET /api/sessions?from=&to=&kind=` (`from` and `to` required, at most 400 days apart; `kind` optional), `POST /api/sessions`; `GET`, `PUT`, `DELETE /api/sessions/{id}`
- **Competitions**: `GET`, `POST /api/competitions`; `GET`, `PUT`, `DELETE /api/competitions/{id}`
- **Goals**: `GET`, `POST /api/goals`; `GET`, `PUT`, `DELETE /api/goals/{id}`
- **Materials**: `GET`, `POST /api/materials`; `PUT`, `DELETE /api/materials/{id}`; `PATCH /api/materials/{id}/status`
- **Measurements**: `GET`, `POST /api/measurements`; `PUT`, `DELETE /api/measurements/{id}`
- **Analytics**: `GET /api/analytics/overview`, `/sparring`, `/competitions`, `/insights` (period `from` and `to`; the last three also take `disciplineId` and `formatId`)

Identity also maps its other endpoints under `/api/auth` (refresh, password reset, ...). The app does not use them.

---

## Thesis concept

The concept of the thesis (in Polish), which names the main features and the stack: [koncepcja_pracy_inzynierskiej_piotr_sarnecki.md](https://github.com/psarnecki/MatForge/blob/main/docs/spec/koncepcja_pracy_inzynierskiej_piotr_sarnecki.md).

---

## Decisions

Every design choice, with its reason, is in the decision log in `docs/spec/00-overview.md`. The D-numbers in this README point there. The HTML mockups the UI was built from are in `docs/design/`.

---

## Scope and limitations

- It runs locally with Docker Compose only. There is no hosting and no HTTPS setup.
- No email service (SMTP provider) is connected, so the app sends no email and has no account confirmation or password reset by email.
- The UI is in English only. All texts are in one file, so the app is prepared for another language.
- Dictionaries (techniques, positions, belts, ...) are fixed and come from seed files. Users cannot add their own entries.
- The fight methods are one shared list for all disciplines.
- One body measurement per day.
- No pagination. Lists are returned in full, which is fine for one athlete's data.
- There is no separate anti-forgery (CSRF) token, on purpose. The auth cookie is HttpOnly with `SameSite=Lax`, the frontend and the API share one origin, there is no CORS, and the API accepts only JSON, which already blocks cross-site writes. The app also runs only locally.
- Contrast, labels, and keyboard use are handled, but there has been no formal accessibility audit.
