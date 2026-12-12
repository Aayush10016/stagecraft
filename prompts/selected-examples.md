# Selected Stagecraft prompts

Each original is an excerpt from an actual project request. The technical restatement explains the same request in engineering terms. Complete session records are tracked in the [AI session index](README.md).

## Test-driven development · Antigravity

> Follow strict Test-Driven Development (Red-Green-Refactor) for every backend feature slice:

> Write failing unit and/or integration tests first. Run the test suite and verify the new tests fail for the expected reason.

**Technical restatement:** For each backend feature, write a focused test that fails for the expected reason. Implement the smallest change that makes it pass, then refactor with the tests in place.

## Reservation transaction · Antigravity

> Save totalPrice = event.ticketPrice * tickets as an immutable snapshot at booking time.

> Inside a single DB transaction: atomically flip booking status from CONFIRMED to CANCELLED and increment event.seatsAvailable by booking.tickets.

**Technical restatement:** Persist the booking total at reservation time so a later price edit leaves past bookings unchanged. On cancellation, update the booking status and restore inventory in one transaction. Apply the transition once per confirmed booking.

## Public registration · Antigravity

> reject or ignore any role field on /api/auth/register so self-escalation is impossible

**Technical restatement:** Assign the patron role on the server during public registration. Ignore any client-supplied role and enforce administrator permissions on protected routes.

## Demo data · ChatGPT / Codex

> I need you to add some events already like 5-6 events in the website alredy so taht way when I submit the prohect the person who reveiws the project can get the full epxerience

**Technical restatement:** Seed five or six upcoming events in the deployed demo so reviewers can register and walk through the booking flow without configuring the catalog.
