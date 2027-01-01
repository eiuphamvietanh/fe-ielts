# Shark IELTS frontend

IELTS Academic Reading and Listening practice. React, TypeScript, Vite, React Router, TanStack Query and
Tailwind CSS. The backend is `shark-ielts-be`; its `docs` folder is the source of truth for the API.

| Feature | Doc |
|---|---|
| Landing page, login, register, profile | [accounts.md](features/accounts.md) |
| Choosing what to practise | [practice.md](features/practice.md) |
| Answering questions and saving | [test-screen.md](features/test-screen.md) |
| Exam mode | [exam-mode.md](features/exam-mode.md) |
| Results | [result.md](features/result.md) |
| History | [history.md](features/history.md) |
| Vocabulary, for students and admins | [vocabulary.md](features/vocabulary.md) |
| Policies and footer | [policies.md](features/policies.md) |
| Writing and publishing tests | [admin.md](features/admin.md) |

## Run

1. Start the backend on `http://localhost:8080`.
2. `npm install`, then `npm run dev`. Vite passes `/api` to the backend, because the backend has no CORS.

In production, serve the built files and `/api` from one address, and send unknown paths to `index.html`.

## First test content

The database starts empty. Make yourself an admin (see the backend README), open **Menu > Manage tests > New
test > Paste JSON**, and paste [samples/reading.json](../samples/reading.json) or
[samples/listening.json](../samples/listening.json). Save, then publish. Their audio and image links are
placeholders that do not work.

## Check

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright). Uses your installed Chrome |

No test needs the backend. Component tests replace `fetch` with `mockApi` in `src/test/render.tsx`. Browser
tests use `e2e/mock-backend.ts`, which follows the backend's rules on CSRF, sessions, exams, answers and vocabulary. If a
backend rule changes, change it there too.

## Folders

| Folder | Holds |
|---|---|
| `src/app` | Routes, page layout, menu |
| `src/shared/api` | `types.ts` (the Java records), `client.ts` (requests and errors), `endpoints.ts` (one function per endpoint) |
| `src/shared/ui`, `lib`, `config` | Buttons, fields, dialogs, helpers, display names |
| `src/features` | One folder per feature, with its tests |

## API client

- **CSRF:** the token is read from the cookie before every write, because login changes it. If there is no
  cookie, such as after logout, the client calls `GET /api/auth/me` first.
- **Errors:** every failure is an `ApiError` with `status`, `message`, `fieldErrors`, `problems` and `rowProblems`. Status 0
  means the server could not be reached.
- **401:** the user becomes logged out, and the login guard opens `/login?next=...`. Login itself is the
  exception.

## Design

Colours, fonts and sizes are variables in `src/index.css`. To use a photo on the landing page, see the comment
in `src/features/home/HeroScene.tsx`.
