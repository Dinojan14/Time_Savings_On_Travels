# Time Savings on Travels — Full-Stack Web Platform

A trilingual (**English**, **தமிழ்**, **සිංහල**) full-stack travel information & live bus dispatch platform for **Mullaitivu District & Northern Province, Sri Lanka** (expandable to all 25 districts).

- **Founded & Managed by:** M. Dinojan
- **Email:** dtnsiblingsdino@gmail.com
- **Phone / WhatsApp:** +94 77 640 3863 (`0776403863`)
- **Address:** Central Bus Stand Road, Mullaitivu, Northern Province, Sri Lanka

---

## Tech Stack

### Frontend
- React 18 + Vite + TypeScript (strict)
- Tailwind CSS + Lucide icons
- `react-router-dom` v6
- `i18next` / `react-i18next` (English, Tamil, Sinhala)
- Leaflet + OpenStreetMap (multi-route polyline selection)
- `@google/model-viewer` (interactive 3D tourist models)
- `react-hook-form` + `zod`

### Backend
- **Node.js 24 + Express** (`server/index.mjs`)
- **Built-in SQLite (`node:sqlite`)** — zero native build steps! Database persists at `server/data/travels.db`
- **Password Hashing:** `node:crypto` `scryptSync` + random salt + `timingSafeEqual`
- **Session Auth:** Opaque Bearer tokens stored in SQLite `sessions` table (7-day expiry)
- Auto-seeds all 25 districts, 53 stops, 23 routes, 79 buses, 6 vehicles, 10 tourist places, 21 official SLTB/Private bus station contacts, and 4 demo accounts on first launch.

---

## Quick Start

### 1. Build & Run Full-Stack Server (Recommended — Single URL)
```bash
npm install
npm run build
npm start
```
Open **http://localhost:3001/** — serves BOTH the React production app AND the Express + SQLite `/api/*` backend!

### 2. Development Mode (Two Terminals)
```bash
# Terminal 1 — Backend API + SQLite (port 3001)
npm run dev:server

# Terminal 2 — Vite Dev Server (port 5173, proxies /api -> 3001)
npm run dev
```

---

## Demo Accounts (Password: `password123`)

| Role | Email | Portal |
|---|---|---|
| **Master Admin** | `admin@travels.lk` | `/admin` & `/timekeeper` |
| **Verified Timekeeper (Mullaitivu)** | `timekeeper@travels.lk` | `/timekeeper` (Live `Travel On` / `Cancel Trip` + add buses) |
| **Pending Timekeeper (Mannar Driver)** | `mannar.driver@travels.lk` | `/timekeeper` (Awaiting Admin approval) |
| **Vehicle Owner & Tourist** | `demo@travels.lk` | `/vehicle-rent/manage` |

---

## Key Features
- **Main Feature — Bus Schedule (`/bus-schedule`):**
  - Multi-route Leaflet map (e.g. Mullaitivu → Vavuniya: 2 routes)
  - Location-based stop arrival times with `Private` / `SLTB / CTB` badges
  - Full-day timetable toggle
  - **Live Main Stand Dispatch:** Timekeepers & Admin mark buses **`Travel On / Departed`**, **`Trip Cancelled`** (with reason), or **`Scheduled`** — stored in SQLite and synced immediately for passengers!
- **Bus Station Contacts (`/bus-schedule/contacts`):** 21 verified SLTB depot, Private/RPTA bus stand, and national hotline (`1958`, `1955`, `1315`) phone numbers.
- **Additional Service — Vehicle Renter (`/vehicle-rent`):** Filter, view 1–10 swipeable photos, owner login CRUD + Admin moderation.
- **Additional Service — Tourist Places (`/tourist-places`):** 10 Mullaitivu attractions with swipe photo gallery, 3D model viewer, map pins, and nearest bus links.
- **Role Portals (`/timekeeper`, `/admin`):** Driver/timekeeper application & verification, bus approvals, live dispatch, vehicle moderation, and tourist place management.

---

## API Endpoints Overview
- `GET /api/health` — DB status & table counts
- `GET /api/events` — **Real-time Server-Sent Events (SSE)** stream (`buses:live`, `buses:changed`, `vehicles:changed`, `tourist:changed`, `users:changed`)
- `POST /api/uploads` — Authenticated JPG/PNG/WebP image upload (saved to `server/data/uploads/` and served at `/uploads/...`, max 2MB)
- `POST /api/auth/login`, `/register`, `/register-timekeeper`, `/logout`, `GET /api/auth/me`
- `GET /api/users`, `PATCH /api/users/:id/status` *(Admin)*
- `GET /api/districts`, `GET /api/routes`, `GET /api/station-contacts`
- `GET /api/buses`, `POST /api/buses`, `PUT /api/buses/:id`, `PATCH /api/buses/:id/status`, `PATCH /api/buses/:id/live`, `DELETE /api/buses/:id`
- `GET/POST/PUT/DELETE /api/vehicles`
- `GET/POST/DELETE /api/tourist-places`
- `GET/POST /api/feedback`, `GET/POST /api/contacts`

## Cloud Deployment (Docker / Render / Railway / VPS)
This repository includes a production **`Dockerfile`**, **`render.yaml`**, and **`.env.example`**.
1. Push this project to GitHub.
2. On **Render**: click **New → Blueprint** and select the repository (`render.yaml` automatically configures Docker, HTTPS, `/api/health`, and a persistent 1GB disk mounted at `/app/server/data` storing both `travels.db` and `uploads/`).
3. On any **VPS / Docker host**:
   ```bash
   docker build -t time-savings-travels .
   docker run -d -p 3001:3001 -v travels_data:/app/server/data --name travels time-savings-travels
   ```

## Resetting Seed Data
Delete `server/data/travels.db` and restart `npm start` to re-create and re-seed from `src/data/*.json`.
