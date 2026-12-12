# Stagecraft

Stagecraft is an event booking app built with React, Tailwind CSS, Express, and PostgreSQL. Patrons can search upcoming events and book or cancel tickets. Admins can create, edit, and delete events and add seats.

[Open the live demo](https://stagecraft-three.vercel.app)

## Try the app

1. Create a patron account in the live demo.
2. Search by name or venue, or use the category, date, and price filters.
3. Book tickets for an available event. The demo includes low-stock and sold-out listings.
4. Open **My Bookings**, cancel the booking, then return to the catalog to see the seats restored.

The listings are fictional. No payments are collected.

## Screenshots

Captured during development using the local sample catalog.

**Discover page and quick filters**

![Discover page](docs/screenshots/discover.png)

**Event catalog and search filters**

![Event catalog](docs/screenshots/event-catalog.png)

**Booking two tickets**

![Booking drawer](docs/screenshots/booking-drawer.jpg)

**Confirmed booking and cancellation control**

![My Bookings showing two confirmed tickets](docs/screenshots/my-bookings.png)

This screenshot is from an earlier interface revision.

**Managing events and inventory**

![Admin console](docs/screenshots/admin-console.png)

## Run locally

Install Node.js 22 and Docker Compose. Run the following from the repository root.

```sh
docker compose up -d --wait
cp backend/.env.example backend/.env
cp backend/.env.test.example backend/.env.test
```

Set a separate `JWT_SECRET` of at least 16 characters in each environment file. To load local sample data, set two distinct passwords of at least 12 characters in `backend/.env` as `SEED_ADMIN_PASSWORD` and `SEED_PATRON_PASSWORD`.

```sh
cd backend
npm ci
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed    # Optional
npm run dev
```

In a second terminal, from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite forwards API requests to <http://localhost:4000>. The local seed creates the users `admin@stagecraft.in` and `patron@stagecraft.in` with the passwords you configured.

## Tests

After preparing the environment files and starting PostgreSQL, run the following in separate terminals from the repository root.

```sh
cd backend
npm run prisma:migrate:test
npm run typecheck
npm test
```

```sh
cd frontend
npm run typecheck
npm test
npm run build
```

The backend suite includes PostgreSQL integration tests for role checks, filters, concurrent bookings, and cancellation. [Test report](docs/test-report.md) · [GitHub Actions](https://github.com/Aayush10016/stagecraft/actions)

## How booking works

- The service layer contains the business rules. Express routes handle HTTP and Prisma repositories handle persistence.
- A conditional PostgreSQL update reserves seats and writes the booking in one transaction. If the booking write fails, the seat update rolls back. The transaction stores the total at the ticket price at booking time.
- Cancellation checks the owner and event time, changes the booking status, and restores the seats in one transaction. The status update only applies to a confirmed booking.

## API

| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Public |
| GET | /api/auth/me, /api/events, /api/events/search | Signed in |
| POST | /api/events/:id/book | Signed in |
| GET | /api/bookings/me | Signed in |
| POST | /api/bookings/:id/cancel | Booking owner |
| POST | /api/events, /api/events/:id/add-seats | Admin |
| PUT, DELETE | /api/events/:id | Admin |

Use a bearer token for protected requests. Search accepts `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`.

## Deploy

The repo root builds the Express app and Vite assets on Vercel. Set `DATABASE_URL` and `JWT_SECRET` in the project environment. The build applies pending Prisma migrations. To initialize a fresh demo database, set `STAGECRAFT_SEED_DEMO_EVENTS=1` for one deployment. The seed leaves existing inventory and bookings intact.

Public registration creates patrons. To set up a production admin, register on the live site, then run the following against the Stagecraft database using the registered email. Sign out and sign back in before opening `/admin`.

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = lower('your-registered-email@example.com') AND role = 'USER'
RETURNING email, role;
```

## My AI Usage

- **Google Antigravity** assisted with the project structure, Prisma schema, backend test cases and implementation, and the React UI. The local development history contains tests committed before the corresponding auth, events, and booking implementation.
- **ChatGPT/Codex** assisted with packaging and deployment to Vercel, adding sample events, auditing the assignment requirements, and improving the documentation and verification workflow.

AI helped draft the first version of several files and tests. Reviewing the submission exposed two things that still had to be checked directly: whether the uploaded Git history showed the test-first sequence, and whether the PostgreSQL tests had actually run. The test report distinguishes executed checks from checks that require a database.

Examples of development directions, paraphrased for this README:

- Write booking tests for simultaneous requests competing for the final seats. Check the returned statuses and remaining inventory.
- Store the booking total at purchase time so an admin’s price change leaves previous bookings intact.
- Test owner-only cancellation and confirm that a second cancellation leaves seat inventory unchanged.

[Development sequence](docs/development-history.md) · [AI session records](prompts/)
