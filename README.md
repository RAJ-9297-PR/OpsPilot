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

- **Backend as Source of Truth (Local Live Mode):** Operational KPI calculations, Ollama `qwen3:4b` inference, risk scoring, approval gates, replenishment rules, and outcome target evaluation execute inside the consolidated 79-node n8n workflow (`backend-reference/Backend OPSPILOT.json`), backed by SQLite and served read-only via `backend-reference/read-server.cjs`.
- **Hosted Preview Environment:** Enabled explicitly via `VITE_USE_DEMO_DATA=true` (configured automatically for Netlify production builds in `netlify.toml`), running simulated operational fixtures where approvals, rejections, replenishment updates, and outcome evaluations persist in browser `sessionStorage` for the active session only and never mutate a live SQLite database or n8n workflow. Local Live Mode (`VITE_USE_DEMO_DATA=false`) does not automatically switch into Preview Environment when local services go down — unavailable services are reported accurately (`Not Connected` / `Offline`), and failed webhook mutations return explicit errors.
- **Secret Isolation:** No credentials, encryption keys, or tokens are stored in browser code, `VITE_` environment variables, or `localStorage`.

---

## Implemented Pages & Navigation

| Route | Page | Capabilities |
|---|---|---|
| `/` | **Executive Overview** | Aggregated KPIs, decisions/replenishments timeline, severity distribution, outcome target achievement chart, and recent AI decisions |
| `/analyze` | **Analyze Operation** | 7-metric warehouse input form, collapsible context, live 4-stage pipeline stepper, Ollama `qwen3:4b` bottleneck diagnosis, confidence score, and governance routing |
| `/decisions` | **Decisions & Approvals** | Filterable decision queue with separate glass row cards and human-in-the-loop **Approve & execute / Reject** actions resuming n8n `Wait` executions (or session-scoped preview state) |
| `/replenishment` | **Replenishment Requests** | Procurement/stock queue, status filters, search, and lifecycle status updates (`PATCH /webhook/replenishment-requests/status`) |
| `/outcomes` | **Outcome Monitoring** | Before/after metric delta table (`shortage`, `processing_time`, `complaints`) and **Record Outcome** evaluation form (`POST /webhook/operations_outcome`) |
| `/audit` | **Audit Trail** | Compliance event log (`AI_DECISION`, `APPROVAL`, `EXECUTION`, `OUTCOME`) with type tabs, search, and CSV export |
| `/architecture` | **Backend & Workflow** | Interactive n8n workflow canvas inspecting all stages, webhooks, SQLite Data Tables, and live service telemetry |
| `/settings` | **Settings** | Live service health diagnostics (`n8n Workflow Engine`, `Ollama · qwen3:4b`, `SQLite Data Read Bridge`), runtime proxy configuration, and display preferences |

- **Command Palette & Keyboard Navigation:** Press `⌘K` / `Ctrl+K` (or click the `⌘K` badge in the sidebar) to open the floating Command Palette for instant route switching, `CASE-`/`REQ-`/`AUD-` search routing, and Obsidian Dark / Light theme toggling. Queues and logs also support `↑` / `↓` (`J` / `K`) row selection, `Enter` to open details, `R` to refresh, and `Esc` to dismiss modals or clear selection.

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

*(Set `VITE_USE_DEMO_DATA=true` to run the UI standalone in Preview Environment mode without n8n or Ollama. When running `read-server.cjs`, you can optionally set `N8N_DB_PATH` to point to a custom `database.sqlite` path; otherwise it uses the default local n8n SQLite path.)*

### 3. Install & Run (Local Live Mode)

```bash
npm install

# Terminal 1: n8n workflow engine (port 5678)
n8n start

# Terminal 2: SQLite read-only bridge (port 3002; optional N8N_DB_PATH override)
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

## Netlify Deployment (Hosted Preview Environment)

`netlify.toml` is preconfigured to run `npm run build`, publish `dist/`, handle SPA fallback redirects (`/* -> /index.html`), and automatically set `VITE_USE_DEMO_DATA = "true"` under `[build.environment]`. Because local n8n, Ollama, and SQLite services are not exposed in hosted static deployments, Settings and Backend & Workflow report `Not Connected` / `Offline` accurately, and interactive preview mutations remain scoped to browser `sessionStorage`.
