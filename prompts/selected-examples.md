# Selected Stagecraft prompts

The polished prompts are rewrites. The quoted excerpts come from the original requests. These examples cover selected parts of the work.

## Test-driven development · Antigravity

**Polished prompt**

Start each backend feature with a test that fails for the right reason. Make it pass with the smallest change, then clean up the code and rerun the tests.

**Original excerpts**

> Follow strict Test-Driven Development (Red-Green-Refactor) for every backend feature slice:

> Write failing unit and/or integration tests first. Run the test suite and verify the new tests fail for the expected reason.

**Technical note**

A meaningful red test shows the feature is missing. The green test then protects the behavior during refactoring.

## Booking totals and cancellations · Antigravity

**Polished prompt**

Save the total when a booking is made. If the owner cancels, mark the booking cancelled and put the seats back in the same transaction. A second cancellation should leave inventory alone.

**Original excerpts**

> Save totalPrice = event.ticketPrice * tickets as an immutable snapshot at booking time.

> Inside a single DB transaction: atomically flip booking status from CONFIRMED to CANCELLED and increment event.seatsAvailable by booking.tickets.

**Technical note**

The stored total survives later price edits. A conditional status change ensures a retry only restores seats once.

## Public registration · Antigravity

**Polished prompt**

Give new users the patron role on the server. Ignore any role sent with the signup form and check admin permissions on the API routes that manage events.

**Original excerpt**

> reject or ignore any role field on /api/auth/register so self-escalation is impossible

**Technical note**

The API owns role assignment and enforces authorization even if a client sends extra fields.

## Demo catalog · ChatGPT / Codex

**Polished prompt**

Seed five or six upcoming events in the live demo so a reviewer can register, browse, and book a ticket without setting up the database.

**Original excerpt**

> I need you to add some events already like 5-6 events in the website alredy so that way when I submit the project the person who reveiws the project can get the full epxerience

**Technical note**

The sample data gives reviewers available, low-stock, and sold-out examples to try.

## Concurrent seat reservations · Antigravity

**Polished prompt**

Keep the seat update and booking insert in one database transaction. If two requests compete for the last seats, only accept as many tickets as are still available.

**Original excerpt**

> Concurrency Safety: Execute seat decrement and booking creation inside a single database transaction using an atomic conditional update

**Technical note**

A conditional update checks remaining inventory in the database at the moment it changes. If the booking insert fails, the transaction rolls back the reservation.

## Unique event codes · Antigravity

**Polished prompt**

Reject duplicate event codes when admins create or edit an event. An admin should still be able to edit an event and keep its existing code.

**Original excerpt**

> Full Event CRUD, duplicate eventCode rejection on POST and PUT, allowing self-update with unchanged eventCode, GET /api/events excluding past events, GET /api/events/search across name, venue, category, date range, and price range.

**Technical note**

Creation and updates enforce the same uniqueness rule. An event can keep its own code because the conflict concerns another record.

## Event search · Antigravity

**Polished prompt**

Let users combine name, venue, category, date, and price filters. Send those filters to the search endpoint and let users clear them in one step.

**Original excerpt**

> category segmented pills (ALL, CONCERT, CONFERENCE, SPORTS, THEATRE), debounced search input for name/venue, plus an expandable inline filter row for Date Range and Price Range wired directly to GET /api/events/search

**Technical note**

Debouncing reduces requests while someone types. The backend applies the filters together, so results stay consistent with the active controls.

## Adding seats · Antigravity

**Polished prompt**

Let admins add a positive whole number of seats to an event. Apply the change as an increment so it works safely alongside bookings.

**Original excerpt**

> Validate seats is a strict whole integer >= 1 (400 otherwise) and atomically increment seatsAvailable.

**Technical note**

Validation rejects fractional or nonpositive seat counts. A database increment avoids overwriting a seat count changed by another request.
