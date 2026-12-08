# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks  
**Tech Stack:** React + Vite, Express.js, MongoDB + Mongoose, JWT, bcrypt, `node-cache`, and Node.js `EventEmitter`

---

## Project Overview

SwiftParcel is a full-stack courier booking and real-time parcel tracking system. It enables customers and staff/admins to register and authenticate securely, create courier bookings with automatic tracking IDs, track parcel status updates, leverage in-memory caching for fast tracking lookups, and trigger event-driven notifications/logging via Node.js `EventEmitter`.

---

## Project Structure

```text
itue301-exam-24it054-C1/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js          # Express entry point
│   ├── config/            # MongoDB (db.js) & node-cache (cache.js)
│   ├── controllers/       # Auth, Hub, and Parcel request handlers
│   ├── events/            # Shared ParcelEventEmitter instance
│   ├── listeners/         # Async parcel-booked SMS notification listener
│   ├── middleware/        # requestLogger, authGuard/authorize, validateParcel, errorHandler
│   ├── models/            # Customer, Hub, and Parcel Mongoose schemas
│   ├── routes/            # Express API v1 route definitions
│   ├── scripts/           # Hub seed script (seedHubs.js)
│   └── utils/             # AppError, asyncHandler, dbErrorHandler
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── components/    # NavBar, ParcelCard, ProtectedRoute
        ├── context/       # AuthContext (customer, token, role, login, logout)
        ├── pages/         # LoginPage, BookParcelPage, MyParcelsPage, AgentPanel (lazy)
        └── services/      # Axios client & API wrappers
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection URI)

---

## Setup & Run Instructions

### 1. Clone & Navigate

```bash
git clone https://github.com/hardiknandaniya28/itue301-exam-24it054-C1.git
cd itue301-exam-24it054-C1
```

### 2. Backend Setup & Run

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your `MONGO_URI` and `JWT_SECRET`. Never commit `.env` or real credentials to Git.

Seed the initial hubs (inserts operational and non-operational hubs):

```bash
npm run seed:hubs
```

Start the backend server:

```bash
node server.js
# or: npm start / npm run dev
```

### 3. Frontend Setup & Run

Open a new terminal from the repository root:

```bash
cd frontend
npm install
cp .env.example .env
```

Start the frontend development server:

```bash
npm run dev
```

Build the frontend for production:

```bash
npm run build
```

---

## Environment Variables

### `backend/.env.example`
- `PORT` — Backend server port (default: `5000`)
- `NODE_ENV` — Runtime environment (`development` / `production`)
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Secret key used to sign JWT tokens
- `JWT_EXPIRES_IN` — JWT expiration window (e.g., `7d`)
- `CLIENT_URL` — Allowed frontend origin for CORS (default: `http://localhost:5173`)
- `CACHE_TTL_SECONDS` — Default TTL for `node-cache` entries

### `frontend/.env.example`
- `VITE_API_URL` — Base URL of the backend API (default: `http://localhost:5000`)

---

## Caching (`node-cache`) & Performance Benchmark

`GET /api/v1/hubs` (unfiltered) uses a shared `node-cache` instance configured in `backend/config/cache.js` with key `hubs:all` and a **60-second TTL**:
- **Cache Miss (`X-Cache: MISS`)**: Queries MongoDB `Hub` collection, caches the result under `hubs:all` for `60` seconds, and sets `X-Cache: MISS`.
- **Cache Hit (`X-Cache: HIT`)**: Returns the cached payload directly from memory and sets `X-Cache: HIT`.
- **Invalidation**: `PATCH /api/v1/hubs/:id` (agent-only) calls `cache.del('hubs:all')` after updating MongoDB, so the next `GET /api/v1/hubs` returns `X-Cache: MISS` with fresh data.

### How to Test with `curl` (Windows PowerShell)

1. Start the backend (`cd backend; node server.js`) and inspect headers on two consecutive `GET` requests:
   ```powershell
   curl.exe -i http://localhost:5000/api/v1/hubs
   # First response header includes: X-Cache: MISS

   curl.exe -i http://localhost:5000/api/v1/hubs
   # Second response header (within 60s) includes: X-Cache: HIT
   ```
2. Update a hub as an `agent` using `PATCH /api/v1/hubs/<HUB_ID>`, then re-fetch:
   ```powershell
   curl.exe -i -X PATCH "http://localhost:5000/api/v1/hubs/<HUB_ID>" `
     -H "Authorization: Bearer <AGENT_JWT>" `
     -H "Content-Type: application/json" `
     -d "{\"isOperational\":true}"

   curl.exe -i http://localhost:5000/api/v1/hubs
   # Response header includes: X-Cache: MISS (with updated hub data)
   ```

### How to Test with Thunder Client
1. **GET Request**: `GET http://localhost:5000/api/v1/hubs` -> Send once and check **Headers** tab for `X-Cache: MISS`. Send again within 60s and verify `X-Cache: HIT`.
2. **PATCH Request**: `PATCH http://localhost:5000/api/v1/hubs/<HUB_ID>` with Header `Authorization: Bearer <AGENT_JWT>` and JSON Body `{"isOperational": true}` -> Send (`200 OK`).
3. **Verify Invalidation**: Re-send `GET http://localhost:5000/api/v1/hubs` -> **Headers** tab shows `X-Cache: MISS` and the updated `isOperational` value in the JSON body.

### Measured Response Times (`GET /api/v1/hubs`)

Measured against live MongoDB Atlas (`swiftparcel` database) across three cache-miss requests (cold cache + post-invalidation via `PATCH /api/v1/hubs/:id`) and three immediate cache-hit requests:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | ---: | ---: |
| Run 1 | 48.08 | 4.27 |
| Run 2 | 31.57 | 10.70 |
| Run 3 | 27.13 | 6.22 |
| **Average** | **35.59 ms** | **7.06 ms** |

**Interpretation:** Serving `GET /api/v1/hubs` from `node-cache` reduced end-to-end HTTP response time from an average of **35.59 ms** (`MISS`) to **7.06 ms** (`HIT`) — roughly **5.0x faster** (~80% latency reduction) — by eliminating the network round-trip and query execution against MongoDB Atlas while preserving data freshness through immediate invalidation on `PATCH /api/v1/hubs/:id`.

---

## Scaling Analysis (Multi-Instance Behind a Load Balancer)

Running three SwiftParcel backend instances behind a load balancer causes `node-cache` data inconsistency because each instance maintains its own process-local memory: a `PATCH /api/v1/hubs/:id` request only invalidates `hubs:all` on the instance that handled it, leaving the other two instances serving stale hub data until their 60s TTL expires.
Similarly, Node.js `EventEmitter` is strictly in-process, so `parcel-booked` events emitted on one instance cannot be observed by listeners on other instances, and pending asynchronous notifications are lost if that process crashes or restarts.
Replacing `node-cache` with a shared distributed cache such as **Redis** ensures all instances read and invalidate a single consistent cache state, while replacing `EventEmitter` with a message broker such as **RabbitMQ** or **Kafka** enables durable, cross-instance event delivery to decoupled worker consumers.
Externalizing both cache state and event queues out of Node.js process memory enforces **stateless service design**, allowing the load balancer to route any request to any instance interchangeably without sticky sessions and enabling reliable horizontal scaling.
