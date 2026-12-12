# STAGECRAFT — Live Event Box Office (Event Ticket Booking System)

A full-stack **Event Ticket Booking System** engineered with **Clean Layered Architecture**, **SOLID** principles, **atomic PostgreSQL seat locking**, **strict Red-Green-Refactor TDD**, and a tactile **"Obsidian Stage & Brass Foil"** React + Tailwind UI.

---

## Architecture & Engineering Rationale

### 1. Clean Layered Architecture & SOLID
Both the backend domain and HTTP transport layers are cleanly separated using **Constructor Dependency Injection**:

- **Domain Layer (`backend/src/domain/`)**: Pure TypeScript entities (`User`, `Event`, `Booking`), typed `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), monetary integer-cent arithmetic (`money.ts`), normalization helpers (`normalize.ts`), and repository/security interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`, `IPasswordHasher`, `ITokenService`). Zero dependencies on Prisma or Express.
- **Service Layer (`backend/src/services/`)**: Pure business rules (`AuthService`, `EventService`, `BookingService`) depending strictly on domain interfaces, enabling fast isolated unit testing with in-memory fakes.
- **Infrastructure Layer (`backend/src/infrastructure/`)**: Concrete Prisma PostgreSQL repositories (`PrismaUserRepository`, `PrismaEventRepository`, `PrismaBookingRepository`) and cryptographic adapters (`BcryptPasswordHasher`, `JwtTokenService`).
- **HTTP Layer (`backend/src/http/`)**: Zod request validators, JWT/RBAC middlewares (`createAuthenticateMiddleware`, `requireAdmin`), thin controllers (`AuthController`, `EventController`, `BookingController`), and centralized `errorHandler` returning a consistent JSON error envelope:
  ```json
  {
    "error": {
      "code": "MACHINE_READABLE_CODE",
      "message": "Clear human explanation",
      "details": []
    }
  }
  ```

### 2. Concurrency-Safe Atomic Seat Locking
To guarantee **zero overselling** when parallel requests compete for the final seats, `PrismaBookingRepository.bookTicketsAtomically` executes an atomic conditional `UPDATE` inside a PostgreSQL transaction:

```sql
UPDATE events
SET seats_available = seats_available - $1, updated_at = NOW()
WHERE id = $2::uuid AND seats_available >= $1 AND date_time > $3
RETURNING id, ticket_price
```

PostgreSQL acquires a row-level lock on the target event row, serializes concurrent transactions, and re-evaluates `seats_available >= tickets` after the prior transaction commits. Total prices are computed via integer-cent arithmetic (`multiplyMoney`) and persisted as immutable `Decimal(10, 2)` snapshots.

Similarly, `cancelBookingAtomically` uses a conditional `UPDATE bookings SET status = 'CANCELLED' WHERE id = $1 AND user_id = $2 AND status = 'CONFIRMED'` inside a transaction before restoring `seats_available`, preventing double-cancellation seat inflation.

### 3. Design Direction — "Obsidian Stage & Brass Foil"
Designed as an atmospheric backstage pass & box-office ledger on deep obsidian charcoal (`#0B0C10`) and smoked graphite (`#13151C`), accented with brushed champagne brass (`#E8B84B`) and coral-tangerine (`#FF5A36`). Features interactive cursor-tracking spotlight ticket cards, holographic metallic security strips, live capacity scarcity gauges, a 3D tilting VIP pass preview on sign-in, deterministic SVG barcodes, and rotated `CANCELLED / VOID` stamps.

---

## Local Setup Instructions

### Prerequisites
- **Node.js** (LTS v20+ / v24+)
- **Docker** & **Docker Compose**

### 1. Start PostgreSQL via Docker Compose
From the repository root (`event-ticket-booking/`):

```bash
docker-compose up -d
```

This starts PostgreSQL 16 on host port **`5434`** with persistent named volume `event_booking_postgres_data` and automatically initializes both `event_booking` (development) and `event_booking_test` (integration testing).

### 2. Backend Setup, Migrations & Seed
```bash
cd backend
cp .env.example .env
cp .env.test.example .env.test
# Set JWT_SECRET in both files and the two SEED_*_PASSWORD values in .env.
npm install
npx prisma migrate dev
npm run prisma:migrate:test
npm run prisma:seed
npm run dev
```
The backend API listens on `http://localhost:4000`.

### 3. Frontend Setup
In a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000`.

### 4. Running Tests & Typechecks
```bash
# Backend (TypeScript check + Unit + Real PostgreSQL Integration & Concurrency Tests)
cd backend
npm run typecheck
npm test

# Frontend (TypeScript check + Vitest + React Testing Library + Production Build)
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Local seed data

Set distinct values of at least 12 characters for `SEED_ADMIN_PASSWORD` and `SEED_PATRON_PASSWORD` in `backend/.env`, then run `npm run prisma:seed` from `backend/`. Sign in locally using `admin@stagecraft.in` or `patron@stagecraft.in` and the corresponding password you set.

The seed also creates eight sample events and one sample booking.

---

## REST API Quick Reference

| Method | Endpoint | Access | Description | Success Code |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register standard `USER` (ignores `role` field) | `201` |
| `POST` | `/api/auth/login` | Public | Authenticate credentials & issue JWT | `200` |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile | `200` |
| `GET` | `/api/events` | Authenticated | List upcoming events (`dateTime > now`), `ASC` | `200` |
| `GET` | `/api/events/search` | Authenticated | Filter upcoming events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) | `200` |
| `POST` | `/api/events` | `ADMIN` | Create event (unique uppercase `eventCode`) | `201` |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event (checks `eventCode` collision) | `200` |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete event & clean up related bookings | `204` |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically reserve whole-integer `tickets` | `201` |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically increment `seatsAvailable` | `200` |
| `GET` | `/api/bookings/me` | Authenticated | List user's bookings (`bookedAt DESC`) + event summary | `200` |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Owner-only cancel before start; restores seats | `200` |

---

## Test Suite Execution Summary

### Backend (`backend/` — `npm run typecheck && npm test`)
- **TypeScript (`tsc --noEmit`):** 0 errors
- **Test Files:** **9 / 9 passed**
- **Test Cases:** **57 / 57 passed**
  - `tests/unit/auth.service.test.ts` (4 tests) — email normalization, duplicate email rejection, generic 401 login errors
  - `tests/unit/auth.middleware.test.ts` (5 tests) — Bearer token parsing, JWT verification, `requireAdmin` RBAC
  - `tests/unit/jwt.token.service.test.ts` (4 tests) — token round-trip, wrong secret, expired/malformed rejection
  - `tests/unit/money.test.ts` (4 tests) — integer-cent normalization, multiplication without IEEE-754 drift
  - `tests/unit/event.service.test.ts` (6 tests) — code normalization, upcoming sort, date/price validation, self-update vs collision
  - `tests/unit/booking.service.test.ts` (6 tests) — price snapshot, insufficient seats, past event guard, owner-only cancel
  - `tests/integration/auth.integration.test.ts` (9 tests) — real PostgreSQL registration, role self-escalation prevention, login, `/me`
  - `tests/integration/events.integration.test.ts` (10 tests) — RBAC, unique `eventCode`, combinable search filters, cascade delete
  - `tests/integration/bookings.integration.test.ts` (9 tests) — invalid ticket counts, price snapshot immutability, parallel `Promise.all` oversell prevention, `add-seats`, owner-only cancellation & double-cancel guard

### Frontend (`frontend/` — `npm run typecheck && npm test && npm run build`)
- **TypeScript (`tsc --noEmit`):** 0 errors
- **Vite Production Build (`npm run build`):** Succeeded
- **Test Files:** **4 / 4 passed**
- **Test Cases:** **9 / 9 passed**
  - `tests/EventTicketCard.test.tsx` (3 tests) — low-stock badge, `SOLD OUT` disabled state, `EVENT STARTED` disabled state
  - `tests/BookingDrawer.test.tsx` (2 tests) — quantity stepper `[1, seatsAvailable]` clamping, live total price calculation, submission callback
  - `tests/BookingPassCard.test.tsx` (2 tests) — inline cancellation confirmation flow, `CANCELLED / VOID` stamp & disabled cancel state
  - `tests/EventFormDrawer.test.tsx` (2 tests) — client validation feedback, inline server `EVENT_CODE_EXISTS` error surfacing

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind agentic coding assistant):** Used across the project in structured Red-Green-Refactor milestones to scaffold the Clean Architecture skeleton, generate Prisma schemas, write unit/integration/concurrency test suites, implement Express services/repositories, and craft the React + Tailwind "Swiss Print Box Office" UI.

### How AI Was Used
- **Architecture & TDD Workflow:** Guided slice-by-slice Red-Green-Refactor development (writing failing tests before production code for Auth, Events, and Bookings) and enforcing constructor dependency injection between services and repository/security interfaces.
- **Database & Concurrency Design:** Assisted in designing the row-locked conditional PostgreSQL `UPDATE` transaction in `PrismaBookingRepository` and integer-cent monetary arithmetic in `money.ts`.
- **Frontend Craft & Component Testing:** Generated the perforated ticket card layout, slide-over booking/admin drawers, deterministic SVG barcode utility, and Vitest + React Testing Library component specs.

### Manual Refinements & Verification
- Reviewed all generated domain invariants, PostgreSQL port mapping (`5434` via Docker Compose), Express 5 query/param handling, and test assertions against real PostgreSQL transactions (`event_booking_test`).
- *[Developer Interview Reflection Placeholder: Add personal notes on trade-offs evaluated, edge cases caught during testing, and lessons learned while steering the TDD workflow.]*

## Live deployment

[Open Stagecraft](https://stagecraft-three.vercel.app)

### Reviewer walkthrough

Create a regular account on the live site. The sample catalog includes concerts, theatre, a conference, and a sports event, with available, low-stock, and sold-out listings. Choose an available event, book a pass, then open **My Bookings** to view or cancel it. The listings are fictional and booking a pass does not charge money.

Add the sample listings to a fresh database by running `scripts/seed-demo-events.sql` after applying migrations, or set `STAGECRAFT_SEED_DEMO_EVENTS=1` for one Vercel deployment. Re-running the script leaves existing listings, seat counts, and bookings intact.

### Production accounts and admin access

Anyone can use **Create Account** on the sign-in page to register as a patron. The production database starts without demo accounts. The seeded local accounts use the passwords you choose in `backend/.env`.

To set up a production admin, register your own account on the live site. In the Neon SQL Editor for the Stagecraft production database, run the statement below with the email you registered. Then sign out and back in so the app issues a token with the updated role. Open `/admin` to manage and publish events.

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = lower('your-registered-email@example.com') AND role = 'USER'
RETURNING email, role;
```

Give reviewers a regular account or have them register from the sign-in page. Share any reviewer credentials privately.

### Deploying on Vercel

In the existing Stagecraft Vercel project, open **Settings → Git** and connect `Aayush10016/stagecraft`. Use the repository root, the Express framework preset, and `main` as the production branch. Keep `DATABASE_URL` and `JWT_SECRET` in Vercel's environment settings. The build bundles the frontend, generates the Prisma client, and applies pending database migrations. Once Git is connected, pushes to `main` deploy to production.
