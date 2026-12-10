# Test Execution & Coverage Report

**Executed on:** December 11, 2026  
**Runner:** Vitest v3.2.7 (`@vitest/coverage-v8`)

## Summary

| Layer | Test Files | Tests Passed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Backend (`backend/`)** | 10 passed | 39 / 39 | 92.43% | 85.45% | 99.00% | 92.43% |
| **Frontend (`frontend/`)** | 5 passed | 10 / 10 | 85.83% | 76.45% | 72.72% | 85.83% |
| **Combined Total** | **15 passed** | **49 / 49** | — | — | — | — |

---

## Backend Test Suites (`npm --prefix backend run test:coverage`)

- `tests/unit/database.test.ts` (3 tests) — On-disk SQLite file creation, foreign key enforcement, persistence across close/reopen, case-insensitive unique `event_code`
- `tests/unit/passwordService.test.ts` (2 tests) — Bcrypt hashing and credential verification
- `tests/unit/tokenService.test.ts` (2 tests) — JWT signing, verification, and invalid/tampered token rejection
- `tests/unit/eventValidator.test.ts` (4 tests) — Create/update payload normalization, range checks, search query validation
- `tests/unit/bookingValidator.test.ts` (3 tests) — Whole-number enforcement for ticket bookings and seat additions
- `tests/unit/seed.test.ts` (1 test) — Idempotent seeding of admin, demo attendee, and sample events
- `tests/integration/auth.test.ts` (7 tests) — `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, duplicate email conflict, privilege escalation blocking
- `tests/integration/events.test.ts` (6 tests) — Protected `/api/events` auth guard, Admin RBAC, unique event codes, upcoming-only listing, update/delete
- `tests/integration/search.test.ts` (3 tests) — Multi-criteria search (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`)
- `tests/integration/bookings.test.ts` (8 tests) — Ticket booking, price snapshot invariant, concurrency oversell protection, past-event rejection, `add-seats`, `/api/bookings/me` isolation, owner-only pre-start cancellation, double-cancel prevention

### Backend Coverage Breakdown

| Directory / Area | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/app.ts` | 96.22% | 75.00% | 100.00% | 96.22% |
| `src/controllers` | 91.57% | 83.33% | 100.00% | 91.57% |
| `src/db` (`connection`, `migrate`, `seed`) | 98.37% | 88.88% | 100.00% | 98.37% |
| `src/errors` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware` | 68.51% | 73.33% | 100.00% | 68.51% |
| `src/repositories` | 96.17% | 86.36% | 100.00% | 96.17% |
| `src/routes` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services` | 96.93% | 94.54% | 100.00% | 96.93% |
| `src/utils` | 85.71% | 75.00% | 100.00% | 85.71% |
| `src/validators` | 89.01% | 81.60% | 100.00% | 89.01% |

---

## Frontend Test Suites (`npm --prefix frontend run test:coverage`)

- `src/__tests__/AuthPanel.test.tsx` (3 tests) — Login/register toggle, show-password accessibility state (`aria-pressed`), server error alert, demo quick-fill
- `src/__tests__/EventsDashboard.test.tsx` (3 tests) — Upcoming cards rendering, disabled controls on sold-out & started events, booking modal live total, search & filter reset
- `src/__tests__/BookingsView.test.tsx` (1 test) — Booking status display, pre-start owner cancellation guards, confirmation modal flow
- `src/__tests__/AdminDashboard.test.tsx` (2 tests) — Create, edit, add-seats, and delete event dialogs
- `src/__tests__/AppWorkflow.test.tsx` (1 test) — End-to-end authenticated workflow across Upcoming Events, My Bookings, Admin Console, and Sign Out

## Live Browser End-to-End Verification

- Verified `http://localhost:5173` against live Express + SQLite backend (`http://localhost:4000`) at 1440×900 desktop viewport with zero console or HTTP errors:
  - Demo attendee login, venue search filtering (`Mumbai` → 4 matches) & filter reset (6 events)
  - Sold-out button disabled verification (`The Glass Menagerie Stage Play`, 0 seats)
  - Multi-ticket booking (`2 × $79.99 = $159.98`) and instant seat deduction (`138 → 136`)
  - Self-service cancellation from My Bookings restoring seats and transitioning badge to `Cancelled`
  - Admin Console full lifecycle: Create (`TMP-999`), Edit, Add Seats (`30 → 50`), and Delete
