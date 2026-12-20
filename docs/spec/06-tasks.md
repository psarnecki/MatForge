# 06. Tasks

Work in order. Each task is a small, testable increment with its own Definition of Done (`05-conventions.md`, section 7). Spec references in brackets. Priorities as in `00-overview.md`. After each finished task the agent hands over a `git add` command and a commit title (`05-conventions.md`, section 5); the author commits manually.

## Phase 1: Skeleton

**T01 Repository and tooling** (MUST, done)
- Solution file in the repository root (whatever `dotnet new sln` creates; `.slnx` in the .NET 10 SDK, or `--format sln` if the IDE cannot open it) with 3 projects (`MatForge.Api`, `.Application`, `.Data`) and 2 test projects (`MatForge.UnitTests`, `MatForge.IntegrationTests`), the `Dockerfile` and `.dockerignore` in the root, the API's `wwwroot/` git-ignored, `.editorconfig`, `Directory.Build.props` (nullable, warnings as errors), `.gitignore`, `.git/info/exclude` entries for the agent files (`CLAUDE.md`, `.claude/`, `.cursor/`).
- `docker-compose.yml` with `db` and `app`; `.env.example`; `/health` endpoint. The app's Dockerfile builds the API now; the frontend stage is added in T04.
- Accept: `docker compose up --build` starts everything; `GET /health` returns 200.

**T02 Data model, database, seeding** [01, 07] (MUST, done)
- All entities (including the `TechniqueCategoryDiscipline` and `PositionDiscipline` link tables), enums, EF Core mapping (string enums, precision, indexes, check constraint, delete behavior), first migration.
- Dictionary seeder from JSON files per `07-seed-data.md`; idempotent; it also syncs the category-discipline and position-discipline links.
- Extend `GET /health` (from T01) with a database check (`AppDbContext.Database.CanConnectAsync()`): it returns 200 only when the database is reachable.
- Integration test setup (first use): the `MatForge.IntegrationTests` project with one SQL Server container per test run (Testcontainers) that applies the production migrations. No `WebApplicationFactory` yet.
- Accept: fresh database gets all dictionaries; running the seeder twice changes nothing; an integration test proves idempotence and unique codes. If Testcontainers cannot be made to work in reasonable time, ask the author; the fallback is SQLite in memory.

**T03 Auth, current user, isolation filter** [02 §2, 01 §1] (MUST, done)
- Identity with cookie auth, register/login/logout, `401` for unauthenticated, `ICurrentUser`, global query filters, `GET/PUT/DELETE /api/me`.
- Global exception handler and validation filter (ProblemDetails formats from `02-api.md`).
- Integration test setup: extend the T02 fixture with `WebApplicationFactory` and a helper that creates two logged-in users.
- Accept: integration tests pass for register → login → `GET /api/me` → logout → `401`, and a DbContext-level test (also in `MatForge.IntegrationTests`, on the container database) proves the isolation filter (two stub `ICurrentUser`s: a row added for user A is invisible to user B). Endpoint-level isolation tests start in T05 (clubs).

**T04 Frontend skeleton** [04 §1-3] (MUST, done)
- Vite + React + TypeScript project, `tokens.css` with the design tokens, fonts, `apiFetch`, hand-written DTO types (`src/types.ts`), UI texts in `src/texts.ts`, React Router, a few own small components (Button, Field, Select, Dialog, Toast), responsive app shell (black top bar with links on desktop / with a hamburger side menu on phone), login and register screens, auth guard.
- Accept: user can register and log in from the UI at 390 px and 1440 px; unauthenticated users are redirected to `/login`; the Dockerfile builds the frontend and `docker compose up --build` serves it from the API at `localhost:8080`.

## Phase 2: Profile and sessions

**T05 Lookups, clubs, belts, profile** [02 §3-4, 04 §4.9] (MUST, done)
- `GET /api/lookups`, clubs CRUD (409 rules), `PUT /api/me/belts`, profile screen.
- Accept: club in use cannot be deleted (409, message shown in UI); belt must match discipline (400); isolation tests for clubs.

**T06 Sessions API** [01 §4.4-4.5, 02 §5] (MUST, done)
- Service, DTOs, validators (I-01, I-03, I-05, I-10, I-11, kind rules), Mapperly mapper, controller, range query.
- Accept: create/read/update/delete with rounds; every invariant has a failing-input validator test (unit test when no database is needed, otherwise against the test container); integration tests for the endpoints, including isolation; list returns summaries with round counts; rounds are rejected when the character does not allow them (I-09).
- Changed in T20 (D-55): "every invariant has a failing-input validator test" is replaced by the test suite review; the round rules and the database rules keep their tests.

**T07 Calendar and session form (without rounds)** [04 §4.3-4.4] (MUST, done)
- Month calendar with markers, day list, session form for both kinds, edit and delete.
- Accept: a session can be logged on a phone-width screen in under 60 seconds; defaults from the last session work; server errors appear on fields.

## Phase 3: Rounds, competitions, demo data

**T08 Rounds quick entry** [04 §4.4 step 4] (MUST, done)
- Win/Loss/Draw buttons, round chips, bottom sheet for technique/position/notes, live summary. The section is visible only for characters with `allowsRounds`.
- Rounds of a saved session can be edited and removed in the form. Until then the T07 form keeps the loaded rounds unchanged, so a session with rounds cannot be changed to Other or to a character without sparring (the server's 400 is shown above Save).
- Accept: 8 rounds can be logged with one tap each; technique selector is a select grouped by category and limited to the categories offered in the session's discipline; the position selector lists only the positions offered in that discipline; Draw hides technique/position; saved data round-trips.

**T09 Competitions API and UI** [01 §4.6-4.7, 02 §6, 04 §4.5] (MUST, done)
- Service, validators (I-01, I-04, I-10), controller, list, form with fights, delete with 409 rule.
- Accept: CRUD with fights; technique only for Submission, Throw, or Pin, and only from categories offered in the competition's discipline; integration tests including isolation; usable at 390 px.

**T10 Demo data seeder** [05 §2] (SHOULD, done)
- Deterministic generator (D-47): user `demo@matforge.com` with the password `Demo1234!` (it meets the default Identity password rules); a history of 5 years that **ends on the day of the first start with demo data**, so the dashboard's default 90 days has data on that day; 5-6 grappling and 2-3 other sessions per week; sparring rounds with a realistic distribution (a favorite finish, one recurring weakness, a gradual win-rate improvement, draws); 26 competitions with fights, one of them upcoming. The layout of sessions and results is the same every time, relative to the week of the end date (`new Random(42)`). The seeder does nothing if the demo user already exists. Goals, materials, and measurements are added in T16-T18.
- Also done here (D-47): the performance check and the query plan review moved from T13.
- Accept: with `Seed__DemoData=true`, a fresh start produces the same layout relative to the end date; a second start duplicates nothing; analytics later produce at least one strength and one weakness insight.
- Changed in T20 (D-55): the tests cover seeding, login, a second start, and the validators; the layout and the strength and weakness insights are checked by hand in T22.

## Phase 4: Analytics backend

**T11 Overview and sparring calculators** [03 §2-4] (MUST, done)
- Row records, loaders, pure calculators, `Share` helper, date helpers (weeks, previous period, buckets), endpoints `overview` and `sparring`.
- Also done here (D-44): `from`/`to` defaults and validation, the sparring filters, and `AnalyticsRulesOptions` with `Training.MinSamples` (validated at startup).
- Accept: **GT-01 (distribution part), GT-03, GT-04** pass as unit tests; integration tests for the endpoints, with data created inside the tests (not by the demo generator); empty data returns zeros and nulls.

**T12 Competition analytics and insight rules** [03 §5-6] (MUST, done)
- Competition calculator; `IInsightRule` and all rules from the catalog; extend the options class `AnalyticsRulesOptions` (created in T11, D-44) with the other thresholds and the `Competition` profile; endpoints `competitions` and `insights`.
- Accept: **GT-01 (insights part), GT-02, GT-06** pass; one unit test per rule (fires / does not fire at the boundary values); thresholds are only read from configuration.
- Also done here (D-45): startup validation of every threshold, `samples` and `minSamples` on each insights side, "Other" entries found by their codes, the timeline and method order.

**T13 Analytics hardening** [03 §9] (MUST, done)
- Validation of the filters `disciplineId` and `formatId` (unknown id, format of another discipline; the filters and the `from`/`to` validation are done in T11, D-44), isolation tests for all four endpoints.
- Accept: all analytics tests green.
- Moved after T10 (they need its generated data, D-46), done there (D-47): performance check with 5 years of generated data (under 500 ms; measured median 5-17 ms, maximum 53 ms) and the query plan review (projections, no tracking; no change needed).

## Phase 5: Dashboard and goals

**T14 Dashboard: overview and sparring** [04 §4.2] (MUST, done)
- Period selector with URL state, overview charts, record strip, trend line, finish lists, filters.
- Also done here (D-48): frontend unit tests with Node's built-in test runner (`npm test`), URL keys, CSS bar rows, top 5 finish lists, finish columns aligned with CSS subgrid, comparison hidden for All time, 48 px record numerals on phone, accepted Vite chunk-size warning.
- Accept: matches the visual direction; works at 390 px; loading skeletons; empty state.

**T15 Dashboard: competitions and insights** [04 §4.2] (MUST, done)
- Competition tab, insight sentences built from `rule` + `params` in `texts.ts`, `InsufficientData` message.
- Also done here (D-49): page-wide empty state only without sessions and competitions, insights merged by type with the side in each sentence, no link on the competition missing-data line, percentages rounded half away from zero like the API (100%), `MedalSquare` and `PlaceText` shared, four phone tabs in two rows.
- Accept: every rule code has a sentence in `texts.ts` and renders correctly with its params; demo data shows strengths and weaknesses.

**T16 Goals** [01 §4.8, 02 §7, 03 §8, 04 §4.6] (MUST, done)
- Goal calculator taking `today` as a parameter, service, validators (I-06), controller, UI.
- Demo data: the demo seeder also creates 2 goals for the demo user (D-47).
- Also done here (D-50): list order by state and end date, `400` for fields a type does not use, Delete goal in the edit dialog, Archive/Restore as a form save, two demo goals (prep goal and a five-week round goal), state colors.
- Accept: **GT-05** passes; competition used by a goal cannot be deleted (409); archive works.

## Phase 6: Remaining modules and polish

**T17 Materials library** [01 §4.9, 02 §8, 04 §4.7] (MUST, done)
- Source detection with unit tests (including subdomains such as `www.`, `m.`, `vm.tiktok.com`, `fb.watch`), CRUD, status quick change, filters.
- Changed in T20 (D-55): the source detection tests keep `www.`, `vm.tiktok.com`, and `fb.watch`; `m.` is no longer a separate case.
- Demo data: the demo seeder also creates a few sample materials for the demo user (D-47).
- Also done here (D-51): list newest first, `400` for an unknown category filter, URL rules (absolute `http` or `https`, 500 characters), source detected again on `PUT`, `PATCH` returning the material, filters as two selects, Edit and Delete material in one dialog, 8 demo materials.

**T18 Body measurements** [01 §4.10, 02 §9, 04 §4.8] (MUST, done)
- CRUD with unique date rule, chart.
- Demo data: the demo seeder also creates a few sample measurements for the demo user (D-47).
- Also done here (D-52): `400` for a date after today and for more decimals than a column holds, optional `from`/`to` filters with the competitions rules, chart lines that leave out entries without the shown value, a table of entries at every width with edit and delete in one dialog, 13 demo measurements, `ChartTooltip` shared; known limitation: one entry per day.

**T19 Mobile and design polish** [04] (MUST, done)
- Review every screen at 360, 390, 768, and 1440 px against `docs/design/` and the "do not do this" list; keyboard focus; contrast check; `prefers-reduced-motion`.
- Register form: replace the one-line password hint with a live checklist under the password field, five short items (6+ characters, an uppercase letter, a lowercase letter, a digit, a symbol) that are ticked while the user types. The rules match the server's Identity password settings, which stay the real validation. Texts in `texts.ts`.
- Review editing patterns: consider inline edit instead of a dialog for single-field lists (for example renaming a club). If both patterns are used, follow one rule: single-field list items are edited inline, forms with several fields use a dialog.
- Month picker: on desktop consider anchoring the picker as a small panel directly under the month title (closing on outside click and Escape) instead of a centred dialog; keep the centred dialog on phone.
- Accept: no horizontal scrolling at 360 px.
- Also done here (D-53): the review at four widths with the 992 px threshold for library rows, goal rows, and bar lists; the live password list; shared dialog button rules with red outlined Delete and Remove; the dashboard timeline newest first with Show all; Upcoming on the Competitions page, the Overview filter note, the body chart value axis, the library notes preview, and other small fixes. Editing stays in dialogs (no inline editing) and the month picker stays a centred dialog; future extensions in `08-optional.md` §11.

## Phase 7: Hardening and documentation

**T20 Test suite review** [05 §4, 02 §11] (MUST, done)
- Review the unit, integration, and frontend tests and reduce them to a set the thesis can describe area by area (D-55): the core areas (analytics calculators and rules, the analytics endpoints, sessions with rounds, competitions with fights, goals, login and isolation) fully, the other modules and the demo seeder with one representative test per behavior. Isolation stays one test per resource and one per analytics endpoint (D-46 (2)); account deletion keeps its test (`DELETE /api/me`: all data gone, other users untouched); GT-01 to GT-06 stay unchanged; no production code changes.
- Accept: the counts match D-55 after the final review (299 methods, 432 cases); all tests pass on a clean checkout with Docker running.
- Changed in T20 (D-55): the task was "Integration test sweep": fill the gaps with 400, 404, and 409 tests for every resource and one parameterized isolation test for every endpoint.

**T21 README** (SHOULD, done)
- A short root `README.md` in English (D-54): what the project is and its main features; running with Docker Compose from a fresh clone (copy `.env.example`, `docker compose up --build`, URL and ports); the demo account, with the note that the demo data ends on the day of the first start and how to recreate it (delete the demo account or run `docker compose down -v`, then start again, D-47); a "Tech stack and why" section with one reason per technology from the decision log; a short architecture overview (layers, feature folders); running from the IDE with the connection string in `dotnet user-secrets` (D-30); running the tests; the endpoints by resource; a link to the thesis concept; a pointer to the decision log; scope and limitations.
- Accept: a fresh clone started exactly as the README says runs the app and the demo account works; `.env` and other secrets are not tracked.
- Changed in T21 (D-54): the task was "Material for the thesis" (ERD and architecture images, the endpoint list, notes on D-35 and D-41) plus a README of a few lines. The thesis material is now produced together with the thesis, outside the repository, and the README became a short working description with a "why this technology" section.

**T22 Buffer and final test run** (MUST)
- Bug fixes only. After T20 and T23, a final full test run: `dotnet build`, `dotnet test` with Docker running, and in `frontend` `npm run lint`, `npm run build`, and `npm test`. No tag and no README changes.
- Manual demo check on a fresh database (the T10 points without automated tests, D-55): `docker compose down -v`, `docker compose up --build`, log in with the demo account; the dashboard and the Insights page show data, with both training and competition insights.

**T23 Logout ends the session on the server** [02 §2, §11] (MUST, done)
- `POST /api/auth/logout` updates the user's security stamp before signing out, and the stamp is checked on every request (D-56).
- Accept: a cookie copied before logout returns `401` afterwards, and so does the cookie of the same user's other login; the existing auth tests pass.
- Found during T20 and done on the same branch.
