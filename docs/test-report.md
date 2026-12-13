# Test report

GitHub Actions [Tests run #10](https://github.com/Aayush10016/stagecraft/actions/runs/49083611256) passed on December 13, 2026 for commit [`645670c`](https://github.com/Aayush10016/stagecraft/commit/645670c0b6002252ede2af54aa70f9afe4cc80b8).

| Check | Verified result |
|---|---|
| Backend TypeScript check | Passed |
| PostgreSQL 16 schema migration | Passed |
| Backend unit tests | 31 passed |
| PostgreSQL integration tests | 28 passed across auth, events, and bookings |
| Frontend component tests | 9 passed |
| Frontend production build | Passed |
| Total | 68 tests passed |

The backend job applied the schema migration to a dedicated PostgreSQL test database before running the API integration tests. The booking suite covers concurrent reservations, booking price snapshots, and cancellation. The run includes the backend and frontend JUnit XML artifacts.

[Backend job log](https://github.com/Aayush10016/stagecraft/actions/runs/49083611256/job/150983932677) · [Frontend job log](https://github.com/Aayush10016/stagecraft/actions/runs/49083611256/job/150983932502)
