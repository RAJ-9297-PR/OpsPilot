# OpsPilot — Operations Intelligence Platform

OpsPilot is an enterprise operations intelligence dashboard combining a **React + TypeScript + Vite** frontend with an **n8n automation backend**, local **Ollama (`qwen3:4b`)** AI bottleneck diagnosis, governance & human-in-the-loop approvals, replenishment lifecycle management, outcome monitoring, and immutable audit logging.

---

## Architecture Overview

```text
React + TypeScript (Vite :5173)
  ├── /api/n8n/*  ──► n8n Workflow Engine (:5678) ──► Ollama qwen3:4b (:11434)
  │                    ├── POST  /webhook/operations
  │                    ├── GET   /webhook-waiting/{id}?signature=...&approval=approved|rejected
  │                    ├── PATCH /webhook/replenishment-requests/status
  │                    └── POST  /webhook/operations_outcome
  └── /api/data/* ──► SQLite Read Bridge (backend-reference/read-server.cjs :3002)
                       └── GET /decisions, /replenishment-requests, /outcomes, /audit-log, /health
```

- **Backend as Source of Truth:** Operational KPI calculations, AI analysis, risk scoring, approval gates, replenishment rules, and outcome target evaluation all execute inside the consolidated 79-node n8n workflow (`backend-reference/Backend OPSPILOT.json`).
- **Demo Fallback:** When `VITE_USE_DEMO_DATA=true` (or when local backend services are offline), the dashboard gracefully falls back to simulated demo data with explicit mode indicators and never masks write failures.
- **Secret Isolation:** No credentials, encryption keys, or tokens are stored in browser code, `VITE_` environment variables, or `localStorage`.

---

## Implemented Pages

| Route | Page | Capabilities |
|---|---|---|
| `/` | **Executive Overview** | Live aggregated KPIs, decisions/replenishments timeline, severity distribution, outcome target achievement chart, and recent AI decisions |
| `/analyze` | **Analyze Operation** | 7-metric warehouse input form, collapsible context, live Ollama `qwen3:4b` bottleneck diagnosis, confidence score, and governance routing |
| `/decisions` | **Decisions & Approvals** | Filterable decision queue with expandable details and human-in-the-loop **Approve / Reject** actions resuming n8n `Wait` executions |
| `/replenishment` | **Replenishment Requests** | Live procurement/stock queue, status filters, search, and inline status lifecycle updates (`PATCH /webhook/replenishment-requests/status`) |
| `/outcomes` | **Outcome Monitoring** | Before/after metric delta table (`shortage`, `processing_time`, `complaints`) and **Record Outcome** evaluation form (`POST /webhook/operations_outcome`) |
| `/audit` | **Audit Trail** | Immutable event log (`AI_DECISION`, `APPROVAL`, `EXECUTION`, `OUTCOME`) with type tabs, search, and CSV export |
| `/settings` | **Settings** | Live service health diagnostics (`/api/n8n/healthz`, `/api/data/health`), active proxy configuration, and UI display preferences |

---

## Tech Stack

- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, React Router v7, Recharts, Lucide React
- **Backend & AI:** n8n (`2.36.8`), Ollama (`qwen3:4b`), Node.js SQLite read bridge (`node:sqlite`, zero external dependencies)
- **Tooling & Hosting:** Oxlint, Netlify SPA config (`netlify.toml`)

---

## Local Development Setup

### 1. Prerequisites
- Node.js 22+ (for built-in `node:sqlite` in `read-server.cjs`)
- Local n8n instance with `backend-reference/Backend OPSPILOT.json` imported and published
- Local Ollama running `qwen3:4b` on `http://127.0.0.1:11434`

### 2. Configure Environment
Copy `.env.example` to `.env.local`:

```env
VITE_API_BASE_URL=/api/n8n
VITE_DATA_API_BASE_URL=/api/data
VITE_OPERATIONS_WEBHOOK_PATH=/webhook/operations
VITE_USE_DEMO_DATA=false
```

*(Set `VITE_USE_DEMO_DATA=true` to run the UI standalone in demo mode without n8n or Ollama.)*

### 3. Install & Run

```bash
npm install

# Terminal 1: n8n workflow engine (port 5678)
n8n start

# Terminal 2: SQLite read-only bridge (port 3002)
node backend-reference/read-server.cjs

# Terminal 3: Vite frontend dev server (port 5173)
npm run dev -- --host
```

### 4. Build & Lint

```bash
npm run build
npm run lint
```

---

## Netlify Deployment (Portfolio Demo Mode)

`netlify.toml` is preconfigured to run `npm run build` and publish `dist/` with SPA fallback redirects. For a public static portfolio deployment without a hosted n8n backend, set `VITE_USE_DEMO_DATA=true` in your Netlify environment variables.
