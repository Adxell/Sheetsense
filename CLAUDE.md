# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Sheetsense is an AI-powered Excel reporting platform. Users upload spreadsheets (.xlsx, .xls, .csv), an LLM generates Python/XlsxWriter code to produce professionally formatted Excel reports with native charts, and users download the result. Uses a "bring your own API key" model — AI keys are sent per-request via headers and never stored server-side.

## Development Commands

### Backend (FastAPI + Python 3.12)
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

### Frontend (React 18 + Vite)
```bash
cd frontend
npm run dev      # Vite dev server on port 5173
npm run build    # Production build to dist/
npm run preview  # Preview production build
```

### Docker (full stack)
```bash
docker-compose up --build   # Backend on :8000, Frontend on :80
```

There are no tests or linting configured in this project.

## Architecture

### Backend (`backend/`)

- **main.py** — FastAPI app with all route definitions, CORS middleware, and in-memory database (dicts for users and reports). No external DB; all data is lost on restart.
- **schemas.py** — Pydantic v2 models for all request/response validation.
- **services/auth.py** — `AuthService` class: Argon2 password hashing, JWT (HS256) token creation/validation, FastAPI dependency (`get_current_user`) for protected routes.
- **services/ai_engine.py** — `AIEngine` class: multi-provider LLM support (OpenAI, Anthropic, Gemini). Makes two API calls per report — one for XlsxWriter code generation, one for markdown summary.
- **services/report_processor.py** — `ReportProcessor` class: pandas-based file analysis (schema extraction, column classification) and sandboxed `exec()` of LLM-generated code with restricted builtins and whitelisted modules (pandas, numpy, xlsxwriter only).

### Frontend (`frontend/src/`)

- **App.jsx** — Routes and `AuthProvider` wrapper. `/auth` is public, everything else is protected.
- **hooks/index.jsx** — Three custom hooks: `useAuth` (Context-based auth with localStorage token), `useTheme` (dark/light with system preference default), `useAISettings` (provider/model/apiKey persisted to localStorage).
- **services/api.js** — Fetch-based API client. Auto-injects `Authorization` bearer token and AI config headers (`X-AI-Token`, `X-AI-Provider`, `X-AI-Model`) on every request.
- **components/AuthPage.jsx** — Login/register split-screen layout.
- **components/Dashboard.jsx** — Main layout with file upload, report history sidebar, and report viewer.
- **components/FileUpload.jsx** — react-dropzone integration with simulated progress bar.
- **components/ReportView.jsx** — Multi-tab viewer (Summary via ReactMarkdown, Quick Viz via Recharts, Data Preview table, Generated Code with copy).
- **components/SettingsModal.jsx** — AI provider/model/key configuration (Radix Dialog).
- **lib/utils.js** — `cn()` helper combining clsx + tailwind-merge.

### Vite Dev Proxy

Vite proxies `/auth`, `/reports`, and `/health` to `http://localhost:8000` during development, so the frontend and backend work together without CORS issues on different ports.

## Report Generation Pipeline

1. User uploads file → backend `ReportProcessor.analyze_file()` extracts schema with pandas
2. Schema sent to LLM via `AIEngine` (two calls: code generation + markdown summary)
3. Generated Python code executed in sandboxed `exec()` → XlsxWriter creates .xlsx with Summary/Data/Charts sheets
4. Report metadata saved to in-memory dict, file saved to `exports/` directory
5. Frontend displays summary, preview data, charts, and generated code; download streams the .xlsx

## Key Patterns

- **Per-request AI config**: AI provider, model, and API key are passed via custom HTTP headers (`X-AI-Token`, `X-AI-Provider`, `X-AI-Model`), not stored in any database or config.
- **Auth dependency injection**: Protected routes use `Depends(auth_service.get_current_user)` which extracts and validates the JWT from the Authorization header.
- **Sandboxed execution**: LLM-generated code runs in a restricted `exec()` with only whitelisted builtins and three allowed modules. No filesystem access beyond the output path, no network operations.
- **Tailwind custom design system**: Brand blue color scale, custom fonts (DM Sans, Instrument Serif, JetBrains Mono), glass-card effects, grain texture overlay. Dark mode via class toggle on `<html>`.
- **Radix UI primitives**: Used for Dialog, Tabs, Switch, Select — unstyled accessible components with custom Tailwind styling.

## Environment Variables

Configured in `.env` (see `.env.example`):
- `JWT_SECRET` — JWT signing key (must change for production)
- `TOKEN_EXPIRE_HOURS` — Token validity (default: 24)
- `CORS_ORIGINS` — Comma-separated allowed origins
- `EXPORTS_DIR` — Directory for generated Excel files (default: `./exports`)
