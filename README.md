# CoursePlatform — a Coursera-style mini learning platform

A small, portfolio-quality learning platform with two roles:

- **Instructors** create courses (PDF lessons + quizzes), set passing scores and
  attempt limits, and publish when ready.
- **Students** browse a catalog, enroll, read lessons, take practice quizzes,
  sit a final exam, and download an auto-generated PDF certificate.

**Stack:** Django REST Framework + SimpleJWT (SQLite, local media) ·
React + TypeScript + Vite + Tailwind CSS · TanStack Query · axios.

```
CoursePlatforme/
├── backend/    Django REST API (accounts, courses, quizzes, certificates)
└── frontend/   Vite + React + TypeScript SPA
```

---

## Prerequisites

- Python 3.12+ (tested on 3.14)
- Node.js 20+ (tested on 26)

---

## 1. Backend — http://localhost:8000

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python seed.py                       # demo data + accounts
python manage.py runserver           # http://localhost:8000
```

Run the test suite (grading logic, permission gates, attempt limits,
certificate issuance):

```bash
pytest
```

## 2. Frontend — http://localhost:5173

In a second terminal:

```bash
cd frontend
npm install
npm run dev                          # http://localhost:5173
```

The API base URL is read from `frontend/.env` (`VITE_API_URL`), defaulting to
`http://localhost:8000`. A `.env.example` is provided.

---

## Seeded demo accounts

| Role       | Email                | Password      |
| ---------- | -------------------- | ------------- |
| Instructor | instructor@demo.com  | password123   |
| Student    | student@demo.com     | password123   |

The seed also creates a published **“Python Fundamentals”** course with three
PDF lessons, a practice quiz, and a final exam (pass mark 60%, 3 attempts).

---

## End-to-end walkthrough

1. **Instructor:** log in as `instructor@demo.com` → **Dashboard** →
   *New course* → add metadata, upload PDF lessons, build a per-lesson quiz and
   the final exam (set passing score & max attempts) → **Publish course**.
2. **Student:** log in as `student@demo.com` → **Catalog** (search / filter by
   category) → open a course → **Enroll**.
3. Go to **My Learning → Continue**: read each lesson PDF in the embedded
   viewer, *Mark complete* (progress bar updates), take practice quizzes.
4. Open the **Final Exam**. Fail it once to see the attempt counter, retake,
   then pass it.
5. On passing the final exam the enrollment is marked complete and a
   certificate is generated. Go to **Certificates → Download PDF** and confirm
   your name, the course title, and the issue date.

---

## API overview

| Area         | Endpoints |
| ------------ | --------- |
| Auth         | `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/refresh/`, `GET /api/auth/me/` |
| Catalog      | `GET /api/categories/`, `GET /api/courses/?search=&category=` |
| Instructor   | `GET /api/instructor/courses/`, `POST /api/courses/`, `GET/PATCH/DELETE /api/courses/{slug}/`, `POST /api/courses/{slug}/lessons/`, `GET/PATCH/DELETE /api/lessons/{id}/` |
| Enrollment   | `POST /api/courses/{slug}/enroll/`, `GET /api/enrollments/`, `POST /api/lessons/{id}/complete/` |
| Lesson PDF   | `GET /api/lessons/{id}/pdf/` (auth-gated to enrolled students / owner) |
| Quizzes      | `PUT /api/courses/{slug}/final-quiz/`, `PUT /api/lessons/{id}/quiz/`, `GET /api/quizzes/{id}/`, `POST /api/quizzes/{id}/submit/`, `GET /api/quizzes/{id}/attempts/` |
| Certificates | `GET /api/certificates/`, `GET /api/certificates/{id}/download/` |

Authentication is JWT (`Authorization: Bearer <access>`); the frontend axios
client transparently refreshes expired access tokens.

### Quiz grading rules

- **Single / True-False:** correct iff the one selected choice is the correct one.
- **Multiple select:** all-or-nothing — the selected set must equal the correct
  set exactly.
- `score = round(correct / total * 100)`; `passed = score >= passing_score`.
- Submissions are rejected once `max_attempts` is reached (unless already
  passed). Passing the **final** quiz completes the enrollment and issues the
  certificate.

---

## Push to GitHub

The repo is already initialized with a safe `.gitignore` (no venv, database,
uploaded media, `node_modules`, or `.env` files are ever tracked — only
`*.env.example` templates are). To publish:

```bash
gh repo create course-platform --public --source=. --push
# or, manually:
git remote add origin git@github.com:<you>/course-platform.git
git push -u origin main
```

After cloning fresh, follow the **Backend** and **Frontend** steps above.
`SECRET_KEY` and `DEBUG` can be overridden via `backend/.env`
(see `backend/.env.example`); the committed defaults are insecure dev-only
values intended purely for a local run.

## Notes

- Uploaded PDFs and generated certificates live under `backend/media/`
  (git-ignored). Lesson PDFs are never served statically — they go through an
  auth-gated `FileResponse`.
- Django admin is available at `http://localhost:8000/admin/` (create a
  superuser with `python manage.py createsuperuser`).
- This project targets a clean local run; settings use `DEBUG=True` and are not
  hardened for production.
