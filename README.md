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
│   └── src/
│       ├── config/        # Database and cache configuration
│       ├── controllers/   # Request handlers
│       ├── events/        # Node.js EventEmitter setup & listeners
│       ├── middleware/    # Auth (JWT) & error handling middleware
│       ├── models/        # Mongoose schemas & models
│       ├── routes/        # Express API route definitions
│       └── utils/         # Helper utilities (tracking ID generator, etc.)
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── public/
    └── src/
        ├── components/    # Reusable UI components
        ├── context/       # React Context (auth state, etc.)
        ├── pages/         # Page views (Home, Book, Track, Dashboard, Auth)
        ├── services/      # Axios API client & endpoint wrappers
        └── utils/         # Frontend helpers
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection URI)

---

## Setup Instructions

### 1. Clone & Navigate

```bash
git clone https://github.com/hardiknandaniya28/itue301-exam-24it054-C1.git
cd itue301-exam-24it054-C1
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file from the example template and fill in your local values:

```bash
cp .env.example .env
```

> **Note:** Never commit `.env` or real secrets (MongoDB credentials, JWT secrets, passwords) to Git.

Run the backend development server (once implemented):

```bash
npm run dev
```

### 3. Frontend Setup

Open a new terminal from the repository root:

```bash
cd frontend
npm install
```

Create a `.env` file from the example template:

```bash
cp .env.example .env
```

Run the frontend development server (once implemented):

```bash
npm run dev
```

---

## Environment Variables

### `backend/.env.example`
- `PORT` — Backend server port (default: `5000`)
- `NODE_ENV` — Runtime environment (`development` / `production`)
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Secret key used to sign JWT tokens
- `JWT_EXPIRES_IN` — JWT expiration window (e.g., `7d`)
- `CLIENT_URL` — Allowed frontend origin for CORS (default: `http://localhost:5173`)
- `CACHE_TTL_SECONDS` — Default TTL for `node-cache` entries

### `frontend/.env.example`
- `VITE_API_BASE_URL` — Base URL of the backend API (default: `http://localhost:5000/api`)
