# PHOTORA – Public Photography Awareness Platform

A complete, modern, responsive educational legal awareness web application focused on **public photography, privacy, consent, individual rights, and responsible photography under Indian laws** (aligned with the Constitution of India, **Bharatiya Nyaya Sanhita (BNS) 2023**, IT Act 2000, POCSO Act 2012, DPDP Act 2023, Indian Railways circulars, and Drone Rules 2021).

> **Educational Disclaimer:** PHOTORA provides general public legal awareness only and does not constitute formal legal advice. Rules vary by state, municipality, venue policy, and specific circumstances.

---

## Features & Pages (19 Complete Pages)
- **Home / Landing Page** — Overview, live curriculum stats, core pillars, location strip, interactive suite
- **User Registration, Login & Forgot/Reset Password** — Salted `scrypt` hashing + JWT authentication
- **Learning Dashboard** — Overall progress %, Recharts visualization, achievements, quiz scores, learning history
- **Public Photography Awareness** — 6 core lessons (meaning, public places, privacy/consent, private property, children/POCSO, responsible ethics)
- **Legal Rights in India** — Constitutional Articles 19(1)(a) & 21, BNS 2023 vs IPC mapping, IT Act 66E/67B, rights when questioned
- **Real-Life Photography Situations** — Railway stations, metro rail, malls, colleges, hospitals, govt. buildings, courts, monuments, drones
- **Do's and Don'ts** — Categorized printable interactive checklist
- **Interactive Quiz** — 36 MCQs across Beginner, Intermediate, and Advanced levels with instant explanations
- **Timed Practice Examination** — 15-minute countdown timer, 20 randomized questions, auto-submit, review sheet
- **Learning Flashcards** — 20 interactive 3D flip cards with mastery tracking
- **Scenario-Based Learning** — 18 realistic Indian photography scenarios with legal analysis & recommended actions
- **Legal Reference Library** — 14 verified Indian statutes, judgments, circulars & official government links with verification dates
- **Global Search & Explore** — Cross-module search with suggestions and category filters
- **Bookmarks & Saved Resources** — Save lessons, legal citations, scenarios, and PDFs
- **Downloadable PDF Resources** — 6 real server-generated PDFKit handbooks (navy & gold themed) with preview modal & download counter
- **Course Completion Certificates** — Real landscape PDF certificate generation with unique verification ID & public verifier
- **User Profile** — Edit personal details, change password, full stored quiz/exam results
- **Contact, Feedback & FAQs** — Validated submission form with star rating, helplines, and interactive FAQ accordion
- **Admin Dashboard (RBAC Protected)** — Analytics charts + full CRUD management for users, lessons, legal references, quiz questions, PDFs, feedback inbox, and announcements

---

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Lucide Icons, Recharts
- **Backend:** Node.js, Express, Helmet, CORS, Rate Limiting, JWT, `pdfkit`
- **Database:** Dual adapter supporting **MySQL 8.0+ / MariaDB** (`mysql2/promise` + `database/schema.sql` & `database/seed.sql`) AND zero-setup persistent **built-in SQLite** (`node:sqlite`, active by default when MySQL is not running locally)

---

## Demo Accounts
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@photora.in` | `Admin@123` |
| **Learner** | `aarav@photora.in` | `Learner@123` |

---

## Running Locally

### 1. Start the application (Production Mode — Single Server on Port 5000)
```bash
npm run seed    # Optional: auto-runs on server startup if DB is empty
npm run build   # Builds React SPA into client/dist
npm start       # Serves API + built frontend at http://localhost:5000
```

### 2. Development Mode (Hot Reload)
In terminal 1: `npm run dev:server` (http://localhost:5000)  
In terminal 2: `npm run dev:client` (http://localhost:5173, proxied to `/api`)

### 3. Switching to MySQL 8.0+ / MariaDB
1. Import the schema and seed data into MySQL:
   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```
2. Copy `server/.env.example` to `server/.env` and set:
   ```env
   DB_CLIENT=mysql
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_password
   MYSQL_DATABASE=photora_db
   JWT_SECRET=your-strong-secret-key
   ```
3. Restart `npm start`. The server automatically connects to MySQL.

---

## Project Structure
```
├── database/
│   ├── schema.sql        # Full MySQL 8.0+ relational schema (18 tables)
│   └── seed.sql          # Full MySQL seed data
├── server/
│   └── src/
│       ├── index.js      # Express app & SPA static server
│       ├── db.js         # Dual MySQL / SQLite adapter
│       ├── pdf-generator.js
│       ├── seed.js
│       └── routes/       # auth, content, learning, contact, admin
└── client/
    └── src/
        ├── api/          # Fetch & PDF download client
        ├── context/      # AuthContext, ToastContext
        ├── components/   # Navbar, Footer, Layout, UI
        └── pages/        # All 19 functional pages
```
