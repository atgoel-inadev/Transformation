# DSL Transformation Rule Builder — POC

A browser-based, enterprise-safe transformation rule builder powered by a deterministic DSL engine and an embedded AI Copilot backed by **Phi-3 running locally via Ollama**.

**No `eval`, no `new Function()`, no runtime code execution — ever.**
**No cloud LLM calls — fully local and air-gap safe.**

---

## Architecture

```
dsl-rule-engine-poc/
├── docker-compose.yml              # Orchestrates all 3 services
├── backend/
│   ├── Dockerfile                  # Multi-stage Node.js build → production image
│   ├── .env.example                # Environment variable reference
│   └── src/
│       ├── types/dsl.ts
│       ├── engine/dslExecutor.ts   # Deterministic transformation engine
│       ├── validation/schemaValidator.ts
│       ├── llm/
│       │   ├── ollamaClient.ts     # Ollama /api/chat (Phi-3)
│       │   └── mockLLM.ts          # Deterministic fallback
│       ├── routes/
│       │   ├── preview.ts          # POST /api/preview
│       │   └── llm.ts              # POST /api/llm
│       └── server.ts               # GET /health + routes
├── frontend/
│   ├── Dockerfile                  # Multi-stage Vite build → nginx image
│   ├── nginx.conf                  # Proxies /api/* → backend:3001
│   └── src/
│       ├── types/dsl.ts
│       ├── api/client.ts           # Reads VITE_API_BASE_URL env var
│       ├── components/
│       │   ├── FieldSelector.tsx
│       │   ├── TransformationBuilder.tsx
│       │   ├── LLMPanel.tsx        # Source badge: Phi-3 / Mock
│       │   └── PreviewPanel.tsx
│       └── App.tsx
└── ollama/
    ├── Dockerfile                  # Extends ollama/ollama:latest
    └── entrypoint.sh               # Starts server + auto-pulls phi3 on first run
```

---

## Prerequisites

### For local dev (no Docker)
- **Node.js 18+** — uses native `fetch`
- **npm**
- **Ollama** (optional) — mock fallback runs without it

### For Docker
- **Docker Desktop 4.x+** (or Docker Engine + Compose plugin)
- **~4 GB disk** for the Phi-3 Mini model (downloaded once, cached in a volume)
- Optional: NVIDIA GPU + `nvidia-container-toolkit` for faster inference

---

## Docker — Run Everything with One Command

```bash
cd dsl-rule-engine-poc

docker compose up --build
```

That's it. Compose will:

1. Build the backend image (TypeScript → Node.js)
2. Build the frontend image (Vite → nginx)
3. Build the Ollama image and **auto-pull `phi3`** on first start *(~2.4 GB, one-time)*
4. Wire all three on a private bridge network
5. Serve the app at **http://localhost**

| Service | Internal address | Exposed port |
|---|---|---|
| Frontend (nginx) | — | **80** → http://localhost |
| Backend (Express) | `backend:3001` | 3001 (optional direct access) |
| Ollama (Phi-3) | `ollama:11434` | 11434 (optional direct access) |

### Subsequent runs (model already cached)

```bash
docker compose up
```

The model volume `dsl-ollama-models` persists across restarts — no re-download.

### Stop

```bash
docker compose down          # stop containers, keep volume (model cached)
docker compose down -v       # stop containers AND delete model volume
```

### Use Phi-3 Medium instead of Mini

```bash
OLLAMA_MODEL=phi3:medium docker compose up --build
```

### GPU acceleration (NVIDIA)

Uncomment the `deploy.resources` block in `docker-compose.yml`:

```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: 1
          capabilities: [gpu]
```

Then run as normal. Requires `nvidia-container-toolkit` on the host.

---

## Local Dev — Run Without Docker

---

## Ollama + Phi-3 Setup

### 1. Install Ollama

**Windows / macOS:**
Download and run the installer from https://ollama.com/download

**Linux:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

### 2. Start the Ollama daemon

```bash
ollama serve
# Runs at http://localhost:11434
```

### 3. Pull the Phi-3 model

```bash
# Phi-3 Mini — 3.8B parameters, ~2.4 GB, fast on CPU
ollama pull phi3

# OR Phi-3 Medium — 14B parameters, ~8 GB, higher quality (requires more RAM)
ollama pull phi3:medium
```

### 4. Verify Ollama is working

```bash
ollama run phi3 "Say hello"
# Should respond with a greeting
```

---

### Terminal 1 — Backend

```bash
cd dsl-rule-engine-poc/backend

# (Optional) configure Ollama settings
cp .env.example .env
# Edit .env if Ollama runs on a non-default port or you want phi3:medium

npm install
npm run dev
# → http://localhost:3001
```

### Terminal 2 — Frontend

```bash
cd dsl-rule-engine-poc/frontend
npm install
npm run dev
# → http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## LLM Behaviour

| Scenario | Behaviour |
|---|---|
| Ollama running + `phi3` pulled | Phi-3 generates the DSL operation via `/api/chat` |
| Ollama down / not installed | Auto-fallback to deterministic mock (logged as warning) |
| `USE_OLLAMA=false` in `.env` | Always use mock (good for CI/testing) |
| Model output fails AJV schema | 422 returned — never invalid DSL reaches the engine |

The AI Copilot panel shows a badge:
- **"Phi-3 via Ollama"** (blue) — real inference
- **"Mock (Ollama offline)"** (amber) — fallback active

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env`:

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_URL` | `http://localhost:11434` | Ollama server base URL |
| `OLLAMA_MODEL` | `phi3` | Model name (e.g. `phi3`, `phi3:medium`) |
| `OLLAMA_TIMEOUT_MS` | `30000` | Request timeout in ms |
| `USE_OLLAMA` | `true` | Set to `false` to force mock mode |

---

## DSL Operation Reference

| Type | Required Fields | Description |
|---|---|---|
| `trim` | — | Remove leading/trailing whitespace |
| `remove_prefix` | `value` | Remove prefix string |
| `remove_suffix` | `value` | Remove suffix string |
| `remove_pattern` | `pattern`, `flags?` | Remove regex matches |
| `remove_after` | `delimiter` | Remove everything from delimiter onward |
| `replace_pattern` | `pattern`, `replaceWith`, `flags?` | Replace regex matches |

---

## API Reference

### `POST /api/preview`

Executes a transformation rule against a payload.

**Request:**
```json
{
  "rule": {
    "field": "productCode",
    "operations": [
      { "type": "remove_after", "delimiter": "-" }
    ]
  },
  "payload": {
    "productCode": "INV-2024-00123"
  }
}
```

**Response:**
```json
{ "result": "INV" }
```

---

### `POST /api/llm`

Converts a plain-English description into a DSL operation.
Calls Phi-3 via Ollama; auto-falls back to mock if Ollama is unavailable.
The response header `X-LLM-Source: ollama | mock` indicates which was used.

**Request:**
```json
{ "description": "Remove everything after the dash" }
```

**Response:**
```json
{ "type": "remove_after", "delimiter": "-" }
```

The LLM endpoint **always returns validated JSON only** — never JavaScript.

---

## Enterprise Safety Properties

- **No eval / new Function** — all transformations run through a typed `switch` statement
- **JSON Schema validation** — every request validated with AJV; `additionalProperties: false` on all schemas
- **Regex safety** — patterns validated with `try/catch`; flags restricted to `[gimsuy]`; max 100 chars
- **Exhaustive type checking** — TypeScript `never` guard catches any missing operation case at compile time
- **LLM output validated** — Phi-3 output passes AJV schema validation before being returned or used
- **Local inference only** — Phi-3 runs entirely on-device via Ollama; no data sent to external APIs
- **Graceful degradation** — Ollama unavailability triggers automatic fallback, not a crash
- **HTTP error codes** — 400 bad input, 422 schema failure, 500 unexpected errors

---

## AI Copilot — Prompt Examples

| Prompt | Generated Operation |
|---|---|
| `Remove everything after the dash` | `remove_after` with `"-"` |
| `Trim leading and trailing spaces` | `trim` |
| `Remove all digits` | `remove_pattern` `\d+` |
| `Remove special characters` | `remove_pattern` `[^a-zA-Z0-9\s]` |
| `Replace dashes with underscores` | `replace_pattern` `-` → `_` |
| `Remove prefix INV-` | `remove_prefix` `"INV-"` |
| `Strip everything after the underscore` | `remove_after` `"_"` |
