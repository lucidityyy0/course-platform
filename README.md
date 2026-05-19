# CoursePlatform — a Coursera-style learning platform

A polished, full-stack learning platform with two roles:

- **Instructors** create courses (PDF lessons + quizzes), set passing scores
  and attempt limits, fill in rich details (level, duration, outcomes,
  skills, prerequisites), and publish.
- **Students** browse a rich catalog, open a Coursera-style course page,
  enroll, read lessons, take practice quizzes, sit a final exam, and
  download an auto-generated PDF certificate.

**Stack:** Django REST Framework + SimpleJWT (SQLite, local media) ·
React + TypeScript + Vite + Tailwind CSS · TanStack Query · axios ·
framer-motion · lucide-react.

```
CoursePlatforme/
├── backend/    Django REST API (accounts, courses, quizzes, certificates)
└── frontend/   Vite + React + TypeScript SPA
```

---

## Prerequisites

Install these first on the target PC:

| Tool    | Version           | Check               | Get it                       |
| ------- | ----------------- | ------------------- | ---------------------------- |
| Python  | 3.12+ (3.14 ok)   | `python3 --version` | https://www.python.org/      |
| Node.js | 20+ (26 ok)       | `node --version`    | https://nodejs.org/          |
| Git     | any recent        | `git --version`     | https://git-scm.com/         |

You will need **two terminals** open: one for the backend, one for the
frontend.

---

## 1. Get the code

```bash
git clone https://github.com/lucidityyy0/course-platform.git
cd course-platform
```

---

## 2. Backend — http://localhost:8000

```bash
cd backend

# create + activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate            # Windows (PowerShell): .venv\Scripts\Activate.ps1
                                     # Windows (cmd):        .venv\Scripts\activate.bat

# install dependencies
pip install -r requirements.txt

# create the database and load demo data (6 courses, 2 instructors, 1 student)
python manage.py migrate
python seed.py

# run the API
python manage.py runserver           # serves http://localhost:8000
```

Leave this terminal running. Optional — run the test suite:

```bash
pytest
```

> The SQLite database (`backend/db.sqlite3`) and generated media are **not**
> in git. `migrate` + `seed.py` rebuild everything from scratch, so a fresh
> clone always works. Re-running `python seed.py` regenerates all course
> content (demo user accounts are preserved).

---

## 3. Frontend — http://localhost:5173

In a **second** terminal:

```bash
cd frontend
npm install
npm run dev                          # serves http://localhost:5173
```

Open **http://localhost:5173** in a browser.

The API base URL comes from `VITE_API_URL` (default `http://localhost:8000`).
Override it by copying `frontend/.env.example` to `frontend/.env.local` and
editing the value — see the next section.

---

## 4. Seeded demo accounts

| Role       | Email                | Password    |
| ---------- | -------------------- | ----------- |
| Instructor | instructor@demo.com  | password123 |
| Instructor | marcus@demo.com      | password123 |
| Student    | student@demo.com     | password123 |

The seed creates **6 published courses** across 6 categories (Python for
Data Science, Modern React & TypeScript, Web Security, SQL & Databases,
AWS Cloud Practitioner, Git & GitHub) — each with a subtitle, level,
duration, learning outcomes, skills, prerequisites, lessons, a practice
quiz, and a final exam. The demo student is pre-enrolled in two of them.

> Course cover images load from Unsplash, so they need internet access. With
> no internet, cards fall back to generated icon tiles — the app still works.

---

## 5. Access from another device (phone / another PC on the same network)

By default the dev servers are localhost-only. To reach the app from another
device on the **same Wi-Fi / hotspot**:

1. **Find this PC's local IP address:**
   - macOS: `ipconfig getifaddr en0`
   - Linux: `hostname -I`
   - Windows: `ipconfig` → look for "IPv4 Address" (e.g. `192.168.1.42`)

2. **Point the frontend at that IP.** Create `frontend/.env.local`:
   ```
   VITE_API_URL=http://YOUR_IP:8000
   ```
   (`.env.local` is git-ignored — it stays on this machine.)

3. **Start both servers bound to all interfaces:**
   ```bash
   # backend terminal
   python manage.py runserver 0.0.0.0:8000

   # frontend terminal
   npm run dev -- --host 0.0.0.0
   ```

4. On the other device's browser, open **`http://YOUR_IP:5173`**.

The backend already allows LAN hosts and any `:5173` origin **when
`DEBUG=True`** (development only). Both PCs must be on the same network and
this PC's firewall must allow inbound connections on ports 5173 and 8000.

---

## End-to-end walkthrough

1. **Instructor:** log in as `instructor@demo.com` → **Dashboard** →
   *New course* → add metadata, upload PDF lessons, build a per-lesson quiz
   and the final exam (set passing score & max attempts) → **Publish**.
2. **Student:** log in as `student@demo.com` → **Catalog** (search / filter
   by category) → open a course → **Enroll for free**.
3. **My Learning → Continue:** read each lesson PDF, *Mark complete*
   (progress bar updates), take practice quizzes.
4. Open the **Final Exam**. Fail once to see the attempt counter, retake,
   then pass.
5. Passing the final exam completes the enrollment and issues a certificate.
   Go to **Certificates → Download PDF**.

---

## API overview

| Area         | Endpoints |
| ------------ | --------- |
| Auth         | `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/refresh/`, `GET /api/auth/me/` |
| Catalog      | `GET /api/categories/`, `GET /api/courses/?search=&category=` |
| Instructor   | `GET /api/instructor/courses/`, `POST /api/courses/`, `GET/PATCH/DELETE /api/courses/{slug}/`, `POST /api/courses/{slug}/lessons/`, `GET/PATCH/DELETE /api/lessons/{id}/` |
| Enrollment   | `POST /api/courses/{slug}/enroll/`, `GET /api/enrollments/`, `POST /api/lessons/{id}/complete/` |
| Lesson PDF   | `GET /api/lessons/{id}/pdf/` (auth-gated to enrolled students / owner) |
| Quizzes      | `GET /api/quizzes/{id}/`, `POST /api/quizzes/{id}/submit/`, `GET /api/quizzes/{id}/attempts/` |
| Certificates | `GET /api/certificates/`, `GET /api/certificates/{id}/download/` |

Authentication is JWT (`Authorization: Bearer <access>`); the frontend axios
client transparently refreshes expired access tokens.

### Quiz grading rules

- **Single / True-False:** correct iff the one selected choice is correct.
- **Multiple select:** all-or-nothing — the selected set must equal the
  correct set exactly.
- `score = round(correct / total * 100)`; `passed = score >= passing_score`.
- Submissions are rejected once `max_attempts` is reached (unless already
  passed). Passing the **final** quiz completes the enrollment and issues
  the certificate.

---

## Troubleshooting

- **Blank/white page after login:** make sure the backend is running and
  reachable at the URL in `VITE_API_URL`. Restart `npm run dev` after
  changing any `.env` file (Vite only reads env at startup).
- **`port already in use`:** something is already on 8000/5173. Stop it, or
  run the backend on another port and update `VITE_API_URL` to match.
- **`ModuleNotFoundError` / `django` not found:** the virtualenv isn't
  activated. Re-run the `activate` command for your OS.
- **CORS / network errors from another device:** confirm both PCs are on the
  same network, `frontend/.env.local` uses this PC's LAN IP (not
  `localhost`), and both servers were started with the `0.0.0.0` host flags.
- **Reset all data:** stop the server, delete `backend/db.sqlite3`, then
  `python manage.py migrate && python seed.py`.

## Notes

- Uploaded PDFs and generated certificates live under `backend/media/`
  (git-ignored). Lesson PDFs are never served statically — they go through
  an auth-gated `FileResponse`.
- Django admin: `http://localhost:8000/admin/`
  (`python manage.py createsuperuser`).
- The app defaults to a **light** theme; a dark mode toggle is in the header.
- `SECRET_KEY` and `DEBUG` can be overridden via `backend/.env`
  (see `backend/.env.example`). The committed default key is an insecure
  dev-only value for local runs; this project targets a clean local run and
  is not hardened for production.
