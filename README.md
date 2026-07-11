# Teacher Meeting Scheduler & Attendance Management System

This is a comprehensive, production-ready fullstack solution designed for Teachers to organize meetings/classes seamlessly, sync schedules with Google Calendar, auto-generate Google Meet links, and track Candidate attendance rates with visual analytics.

## Tech Stack
* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Redux Toolkit
* **Backend:** Node.js, Express.js, TypeScript, Mongoose (MongoDB)
* **Background Worker:** Redis + BullMQ (For delayed reminder schedules)
* **Services:** Nodemailer, Google OAuth 2.0, Google Calendar API
* **Docker:** Multi-container deployment

---

## Folder Structure

```text
teacher-meeting-scheduler/
├── backend/                  # Node.js API Service
│   ├── src/
│   │   ├── controllers/      # Route controllers (Auth, Meetings, Attendance, Reports)
│   │   ├── middleware/       # Auth (JWT verification & Role checks)
│   │   ├── models/           # Mongoose schemas (User, Meeting, Attendance, AuditLog)
│   │   ├── services/         # Integrations (Google Calendar, Nodemailer, BullMQ)
│   │   └── index.ts          # Server entry point
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── frontend/                 # Next.js Web App
│   ├── src/
│   │   ├── app/              # App router (Landing page, multi-role Dashboard)
│   │   ├── components/       # Redux provider & shared components
│   │   └── store/            # Redux Toolkit setup (auth and meetings slice)
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── docs/                     # API and database schema documentation
│   ├── er_diagram.md
│   └── swagger.json
├── docker-compose.yml        # Orchestrates mongodb, redis, backend, and frontend
└── README.md                 # Project Setup & Execution guide
```

---

## Local Setup & Quick Start

### 1. Prerequisites
* **Node.js** (v18 or newer)
* **MongoDB** (Running locally on default port `27017`)
* **Redis** (Optional: Running locally on default port `6379` for BullMQ. The system automatically falls back to an in-memory queue if Redis is not running.)

---

### 2. Backend Installation & Run
1. Navigate to backend:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment:
   * Copy `.env.example` to `.env`
   * Update credentials (Google client IDs, email SMTP keys). *Note: The system contains fallback mock mechanisms for OAuth, Meet generation, and Email, allowing immediate functional execution even without real credentials.*
4. Run in Development Mode:
   ```bash
   npm run dev
   ```
   The backend server runs on `http://localhost:5000`.

---

### 3. Frontend Installation & Run
1. Navigate to frontend:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in Development Mode:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

---

## Run with Docker Compose

To spin up the entire application stack including MongoDB, Redis, backend APIs, and the Next.js frontend in containerized environments:

1. Ensure Docker and Docker Compose are installed on your machine.
2. In the root directory (containing `docker-compose.yml`), run:
   ```bash
   docker-compose up --build
   ```
3. The application will be accessible at:
   * **Frontend:** `http://localhost:3000`
   * **Backend APIs:** `http://localhost:5000`
   * **Database:** `mongodb://localhost:27017`

---

## Features Walkthrough
* **Google Sign-In & Developer Bypass:** Access the app using real Google Sign-In or bypass using the Developer Form. Select "Teacher" or "Candidate" to toggle user dashboards.
* **Conflict-Free Scheduling:** When a Teacher creates a meeting, the backend checks for conflicts against the teacher's scheduled meetings, configured working hours, holidays, and custom blocked slots.
* **Attendance Gateway:** Candidates can join meetings with a click. Joining records the exact join time (calculating check-in lateness). Leaving triggers checkout calculations, saving duration, check-out status, and logging results.
* **Report Exporter:** Teachers can search historical data and trigger exports. Select CSV to download an Excel compatible sheet, or Print HTML to generate a printable PDF summary.
* **Immutable Audit Trail:** View system audit logs detailing logins, creation, rescheduling, cancellations, updates, and downloads with user metadata.
