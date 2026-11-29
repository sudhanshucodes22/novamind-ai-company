# NovaMind — Autonomous AI Company OS

> Run your entire startup with an interactive 7-agent AI workforce powered by the Gemini Interactions API, SQLite WAL persistence, real-time cross-department context sync, and 3D WebGL command visualization.

---

## Problem Statement

Early-stage solo founders and student builders juggle market research, system architecture, marketing copy, financial modeling, hiring, and launch ops across disconnected chat threads that forget context the moment you switch tabs.

**NovaMind** replaces fragmented chatbots with a unified **AI Company Operating System**: one **AI CEO (Orchestrator)** coordinating **6 domain-trained AI specialists** backed by shared SQLite memory, multi-turn conversation continuity, and downloadable Markdown deliverables.

---

## Core Capabilities

- **7 Trained Domain Agents**: Each agent carries specialized startup frameworks, units, and output standards (competitor pricing matrices, SQL/REST schemas, verbatim ad hooks, INR/USD unit economics, hiring scorecards, and 14-day SLA runbooks).
- **Live Gemini API + Automatic Failover**: Uses `@google/genai` Interactions API with `thinking_level: 'low'` and a 15-minute circuit-breaker failover chain (`gemini-4-hydrogen` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) plus a deterministic offline fallback so live demos never stall.
- **Native Multilingual Support (English · Hinglish · Hindi Devanagari)**: Automatic per-turn language detection and strict language-lock rules ensure every specialist responds fluently in the founder's language without cross-language drift.
- **Multi-Turn Memory**: Chains `previous_interaction_id` in SQLite (`jarvis_interactions`) alongside serialized conversation history so follow-ups like `"make this cheaper for Indian students"` or `"isko Hindi me samjhao"` retain exact context.
- **Shared Company Context & Cross-Department Peer Sync**: The active startup objective (`company_meta`) and latest peer deliverables (`deliverables`) from SQLite are injected into every specialist's prompt and editable inline from any workspace.
- **Interactive 3D Command Center + Exportable Briefs**: Real-time Three.js / React Three Fiber 3D workforce visualization, live thinking/step HUD, one-click `.MD` export, and a safe 2-step **Reset Demo** button in the top bar.

---

## System Architecture

```mermaid
flowchart LR
  UI["React + Vite + Three.js Frontend\n(3D Hub · AI CEO · 6 JARVIS Consoles)"]
  API["Node HTTP API Router\n(/api/orchestrate · /api/jarvis/execute · /api/company-context)"]
  DB[("SQLite WAL Ledger\n(company_meta · deliverables · approvals · jarvis_threads · jarvis_interactions)")]
  LLM["Gemini Interactions API\n(Auto-Failover + previous_interaction_id)"]

  UI <-->|Typed JSON REST| API
  API <-->|Persist & Sync Context| DB
  API <-->|System Persona + Peer Briefs + Memory| LLM
```

---

## The 7-Agent AI Workforce

| Agent | Department | Trained Specialties |
| :--- | :--- | :--- |
| **AI CEO (`orchestrator`)** | Executive Strategy | Decomposes founder goals, assigns department owners, flags #1 bottleneck & Go/No-Go metrics |
| **AI Researcher (`researcher`)** | Market Intelligence | Benchmarks named competitors with INR/USD pricing tiers, whitespace wedges & retention moats |
| **AI Engineer (`engineer`)** | Full-Stack & Systems | Designs concrete REST routes, PostgreSQL/SQLite schemas, caching (`<200ms`) & rate limits |
| **AI Marketing Manager (`marketing`)** | Growth & Narrative | Writes verbatim viral hooks, reel/post scripts, hero headlines & explicit CTAs |
| **AI Finance Manager (`finance`)** | Fractional CFO | Calculates explicit MRR, AI inference COGS, Gross Margin %, net profit/runway & break-even |
| **AI HR Manager (`hr`)** | Talent & Org Design | Separates AI-automated vs. human roles, salary/equity bands, 60-min work-sample tasks & 30/60/90 goals |
| **AI Operations Manager (`operations`)** | COO & Execution | Builds locked 14-day sprint gates, department handoffs, SLA targets (`p95 < 400ms`) & contingencies |

---

## Quick Start

### Prerequisites
- **Node.js 22+** (uses built-in `node:sqlite` and `process.loadEnvFile`)
- A **Google AI Studio** Gemini API key (free tier supported)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your Gemini API key:
```bash
cp .env.example .env
```
```env
GEMINI_API_KEY=your_google_ai_studio_key_here
GEMINI_MODEL=gemini-4-hydrogen
PORT=3000
```
> `.env` is listed in `.gitignore` and is never committed.

### 3. Run in development mode
```bash
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 4. Production build & standalone server
```bash
npm run build
npm start
```
Serves both the compiled `dist/` frontend and `/api/*` backend on **`http://localhost:3000`**.

---

## Key API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Engine mode (`gemini-live` / `local-fallback`), active model, SQLite counts |
| `GET` | `/api/state` | Hydrates active company objective, deliverables, approvals, and delegations |
| `GET / PUT` | `/api/company-context` | Reads or updates the shared startup objective synced across all 6 specialists |
| `POST` | `/api/orchestrate` | Runs AI CEO decomposition and routes specialists |
| `POST` | `/api/jarvis/execute` | Executes a specialist mission with multi-turn memory & peer context |
| `GET / PUT / DELETE` | `/api/jarvis/thread` | Loads, saves, or clears a specialist's chat history and interaction ID |
| `POST` | `/api/reset` | Resets all SQLite tables for a clean live demo |

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS, Three.js / React Three Fiber, GSAP, Lucide Icons
- **Backend**: Node.js native TypeScript (`node:http`, `node:sqlite` WAL mode), `@google/genai` SDK
