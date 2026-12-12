# Test report

The [GitHub Actions workflow](https://github.com/Aayush10016/stagecraft/actions) runs the backend and frontend suites and publishes JUnit XML for each job. The backend job uses PostgreSQL 16 and runs the application migrations before the tests.

| Check | December 12, 2026 audit |
|---|---|
| Backend unit tests, including UTF-8 password limit tests | 31 passed |
| Backend TypeScript check | Passed |
| Frontend component tests | 9 passed |
| Frontend production build | Passed |
| PostgreSQL integration tests | 28 skipped during setup because the local database was unavailable |

Use the workflow run for the commit under review to verify current results. The integration suite covers authentication and role checks, event filtering and duplicate codes, concurrent reservations, price snapshots, and cancellation.
