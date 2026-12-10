# EventPulse — Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built using **strict Red → Green → Refactor Test-Driven Development (TDD)**, featuring a RESTful TypeScript/Express API backed by a persisted file-based SQLite database and an accessible React + Tailwind CSS v4 single-page application.

---

## Key Features & Business Rules

- **JWT Authentication & Role-Based Access Control (RBAC)**
  - Register (`POST /api/auth/register`) and sign in (`POST /api/auth/login`) with bcrypt-hashed passwords and Bearer JWT tokens.
  - Public registration always provisions standard `'user'` accounts (role escalation payloads are ignored).
  - Protected routes enforce valid JWT authentication (`401 Unauthorized`), and admin routes enforce `'admin'` privileges (`403 Forbidden`).
- **Event Management & Multi-Criteria Search**
  - Every event carries a unique `id`, case-insensitive unique `eventCode`, `name`, `venue`, `category`, ISO `dateTime`, `ticketPrice`, and `seatsAvailable`.
  - `GET /api/events` returns upcoming events sorted chronologically.
  - `GET /api/events/search` filters by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - Admin endpoints allow creating, updating, deleting events, and replenishing capacity (`POST /api/events/:id/add-seats`).
- **Transactional Ticket Booking & Self-Service Cancellation**
  - Ticket counts must be positive whole integers (`>= 1`) and cannot exceed `seatsAvailable`.
  - Past events (`dateTime <= now`) cannot be booked.
  - Bookings run inside atomic SQLite transactions (`db.transaction`) with conditional seat deduction (`WHERE seats_available >= ?`) to prevent overselling under concurrent requests.
  - Every booking stores a snapshot of `totalPrice` (`ticketPrice * tickets` at booking time) so future price edits never retroactively change past orders.
  - Only the booking owner can cancel a booking, only before the event starts, and never twice; cancelling atomically restores seats to `events.seats_available`.

---

## Architecture & Tech Stack

- **Backend (`backend/`)**: Node.js 22, TypeScript, Express, `better-sqlite3` (WAL mode + foreign keys, persisted to disk), `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, Vitest + Supertest.
  - Layered SOLID structure: `routes` → `controllers` → `validators` → `services` → `repositories` → SQLite.
- **Frontend (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, Vitest + React Testing Library.
  - Built with native modal `<dialog>` (`showModal()`), `overscroll-behavior: contain` backdrop containment, semantic landmarks, `:user-invalid` validation feedback, `:focus-visible` outlines, and live status announcements.

---

## Local Setup & Running

### Prerequisites

- **Node.js** `>= 20` (tested on `v22.22.1`) and **npm** `>= 10`

### 1. Install Dependencies

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (Optional)

Copy the example environment file if you want to customize ports, JWT secrets, or database location:

```bash
cp backend/.env.example backend/.env
```

Default values work out-of-the-box (`PORT=4000`, `DATABASE_PATH=./data/events.db`, `CORS_ORIGIN=http://localhost:5173`).

### 3. Seed Sample Data (Optional — Auto-Seeds on Server Startup)

```bash
npm run seed
```

#### Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@eventhub.local` | `Admin@123` |
| **Attendee** | `attendee@eventhub.local` | `Attendee@123` |

*(Quick-fill buttons for both demo accounts are also available directly on the Sign In screen.)*

### 4. Start Backend & Frontend Dev Servers

```bash
npm run dev
```

- **Frontend SPA:** `http://localhost:5173` (proxies `/api` requests to port `4000`)
- **Backend API:** `http://localhost:4000/api`

Or run them separately:

```bash
npm run dev:backend
npm run dev:frontend
```

---

## API Reference

| Method & Endpoint | Access | Description |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Register a new attendee account |
| `POST /api/auth/login` | Public | Authenticate and receive a JWT |
| `GET /api/auth/me` | Protected | Get authenticated user profile |
| `GET /api/events` | Protected | List all upcoming events (sorted by date) |
| `GET /api/events/search` | Protected | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST /api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT /api/events/:id` | Admin | Update event details (enforces unique `eventCode`) |
| `DELETE /api/events/:id` | Admin | Delete an event |
| `POST /api/events/:id/book` | Protected | Book tickets `{ "tickets": 2 }` atomically |
| `POST /api/events/:id/add-seats` | Admin | Add seats `{ "seats": 50 }` atomically |
| `GET /api/bookings/me` | Protected | List the logged-in user's bookings |
| `POST /api/bookings/:id/cancel` | Owner | Cancel booking before event start and restore seats |

---

## Screenshots

### 1. Sign In & Registration Portal
![Sign In and Registration Portal](docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Multi-Criteria Search
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Interactive Booking Modal with Live Price Calculation
![Book Tickets Modal](docs/screenshots/03-book-tickets-modal.png)

### 4. My Bookings & Self-Service Cancellation
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Console (Inventory, Add Seats, Create/Edit/Delete)
![Admin Console](docs/screenshots/05-admin-console.png)

---

## Test Report

Run all backend and frontend tests with coverage:

```bash
npm run test:coverage
```

| Suite | Files | Passed | Statement / Line Coverage | Branch Coverage | Function Coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Backend (`vitest` + `supertest`)** | 10 | **39 / 39** | **92.43%** | **85.45%** | **99.00%** |
| **Frontend (`vitest` + Testing Library)** | 5 | **10 / 10** | **85.83%** | **76.45%** | **72.72%** |
| **Total** | **15** | **49 / 49** | — | — | — |

See the detailed suite-by-suite breakdown in [`docs/test-report.md`](docs/test-report.md).

---

## My AI Usage

### AI Tools Used
- **Gemini AI (Google DeepMind)** — Primary AI coding, architecture, TDD, accessibility, and QA assistant inside the IDE, including browser verification and Modern Web Guidance tooling.

### How I Used AI
1. **Architecture & TDD Planning**: Used Gemini AI to map out a layered SOLID backend (`routes → controllers → validators → services → repositories`) and structure strict **Red → Green → Refactor** commits (`test:` → `feat:` → `refactor:`) across database setup, authentication, events CRUD/search, transactional bookings/cancellations, seeding, and React UI components.
2. **Test Generation & Edge-Case Discovery**: Generated initial failing Vitest + Supertest integration tests for concurrency overselling protection, case-insensitive `eventCode` uniqueness, checkout `totalPrice` snapshots, and owner-only pre-start cancellations before writing production implementations.
3. **Modern Web Standards & Accessibility**: Applied **Modern Web Guidance** for native `<dialog>` top-layer modals (`showModal()` + `::backdrop` scroll containment), `:user-invalid` post-interaction error feedback, WCAG 2.5.3 Label-in-Name button disambiguation, and semantic navigation landmarks.
4. **Live Browser End-to-End QA**: Used the automated browser verifier to exercise the live Vite + Express + SQLite stack across attendee and admin journeys and capture verified screenshots.

### Reflection on AI Impact
- **Velocity & Quality**: AI dramatically accelerated repetitive boilerplate (repository row mappers, DTO types, test fixtures, and Tailwind layouts), leaving more room to focus on transactional integrity and edge cases.
- **Guardrails Matter**: Strict TDD proved essential—for example, writing `AppWorkflow.test.tsx` immediately caught an `AuthContext` race where `useEffect` triggered a redundant `/api/auth/me` call right after `login()`, and Testing Library caught duplicate `"Sign In"` button accessible names before any manual UI bug reached production. Every generated test and implementation change was executed locally and verified against real SQLite disk files and live browser runs.

---

## AI Prompt & Chat History

The session transcript exported by the AI assistant (with local paths redacted) is preserved in [`prompts/`](prompts/).
