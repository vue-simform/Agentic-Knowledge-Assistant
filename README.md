# Agentic Knowledge Assistant

A small "chat with your documents" app. You upload PDF, TXT or Markdown files, then ask questions in a chat window. An AI agent searches your files and answers using only what it finds in them.

**Tech:** React (Vite) + Tailwind CSS · Node.js + Express · MongoDB Atlas (Vector Search) · LangChain (JS) · Google Gemini

> **Status:** Phase 1 (document Q&A) and Phase 2 (database tools) are done. Web search and a calculator are planned. The empty placeholder files for them are already in the repo.

---

## What can you use it for?

- **Team handbook or policy bot** – upload HR or company policy PDFs and ask "How many leave days do I get?"
- **Study helper** – upload lecture notes or a textbook chapter and ask for explanations.
- **Project docs search** – upload README or design docs (`.md`) and ask "How do I deploy this?"
- **Quick report lookup** – upload a long report and ask for a specific number or finding instead of scrolling.

If the answer isn't in your files, the assistant says it couldn't find it instead of guessing.

---

## How it works

```
            Upload a file                              Ask a question
                 |                                           |
                 v                                           v
   POST /api/documents                              POST /api/chat
                 |                                           |
        1. Read the text                          1. Agent receives the question
        2. Cut into ~1000-char chunks             2. Agent calls the "search_documents" tool
        3. Gemini turns each chunk                3. Tool finds the 4 closest chunks
           into a vector (768 numbers)               (Atlas Vector Search)
        4. Save chunks + vectors                  4. Gemini writes an answer from those chunks
           in MongoDB (chunks)                    5. Backend returns { answer, sources }
```

In short, this is RAG (Retrieval-Augmented Generation). The app finds the relevant pieces of your documents first, and the AI answers from those pieces.

**Two MongoDB collections:**
- `documents` – one record per uploaded file (name, size, status, number of chunks)
- `chunks` – the text pieces and their vectors, used for searching

---

## Project structure

```
Agentic-Knowledge-Assistant/
├── backend/                     Express API + AI logic
│   ├── .env.example             Copy this to .env
│   └── src/
│       ├── index.js             Starts the server
│       ├── app.js               Express setup (CORS, JSON, routes, errors)
│       ├── config/              env.js (settings) · db.js (MongoDB connection)
│       ├── routes/              URL -> controller mapping
│       ├── controllers/         Read the request, send the response
│       ├── services/            Business logic (ingestion, chat)
│       ├── models/              Mongoose models (Document)
│       ├── middleware/          File upload rules · error handler
│       └── langchain/           Everything AI-related
│           ├── agent.js         The agent (LLM + tools + system prompt)
│           ├── llm.js           Gemini chat model
│           ├── embeddings.js    Gemini embedding model
│           ├── vectorStore.js   MongoDB Atlas vector store
│           ├── ingest.js        load -> split -> embed -> store
│           ├── prompts/         System prompt (the AI's rules)
│           └── tools/           Tools the agent can use (retriever for now)
├── frontend/                    React app
│   ├── .env.example
│   └── src/
│       ├── main.jsx · App.jsx   App entry
│       ├── routes/              Page routes (/chat, /documents)
│       ├── modules/
│       │   ├── chat/            Chat page, message list, input, useChat hook
│       │   ├── documents/       Upload panel, document list, useDocuments hook
│       │   └── layout/          Header, sidebar, page wrapper
│       └── shared/              API client used by every module
├── docs/                        Extra documentation (empty for now)
├── package.json                 Root scripts
└── pnpm-workspace.yaml          Links backend + frontend into one workspace
```

**Request flow in the backend:** `route -> controller -> service -> langchain / model`. Each layer has one job, so it's easy to find where to change things.

---

## What you need

| Requirement | Notes |
|---|---|
| **Node.js 20+** | Developed on Node 24 |
| **pnpm 9** | `npm i -g pnpm` |
| **MongoDB Atlas account** | The free tier works. Vector Search needs Atlas; a local MongoDB won't do. |
| **Google Gemini API key** | Free key from [Google AI Studio](https://aistudio.google.com/apikey) |

---

## Setup

1. **Install packages**
   ```bash
   pnpm install
   ```

2. **Create the backend config**
   ```bash
   cp backend/.env.example backend/.env
   ```
   Open `backend/.env` and fill in `MONGODB_URI` and `GOOGLE_API_KEY`. Everything else has a default.

3. **Create the Atlas Vector Search index** (one time, see below).

4. **Run both apps** (two terminals)
   ```bash
   pnpm dev:be    # backend  -> http://localhost:5001
   pnpm dev:fe    # frontend -> http://localhost:5173
   ```

5. Open http://localhost:5173, go to **Documents**, upload a file, then go to **Chat** and ask something.

### Atlas Vector Search index

The search won't work without this. Create it once:

Atlas → your cluster → **Search Indexes** → **Create** → choose **Vector Search** → JSON editor. Pick database `agentic_rag`, collection `chunks`, and name the index `vector_index`. If the `chunks` collection doesn't exist yet, upload one document first or create the collection by hand.

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" }
  ]
}
```

`numDimensions` must be equal to `EMBEDDING_DIMENSIONS` in your `.env` (768 by default). If they differ, searches return nothing.

---

## Environment variables

**`backend/.env`**

| Variable | Required | Default | What it does |
|---|---|---|---|
| `MONGODB_URI` | Yes | – | MongoDB Atlas connection string |
| `GOOGLE_API_KEY` | Yes | – | Gemini API key |
| `PORT` | No | `5000` (`.env.example` sets `5001`) | Backend port |
| `MONGODB_DB_NAME` | No | `agentic_rag` | Database name |
| `GEMINI_CHAT_MODEL` | No | `gemini-3.5-flash-lite` | Model that writes answers |
| `GEMINI_EMBEDDING_MODEL` | No | `gemini-embedding-001` | Model that creates vectors |
| `EMBEDDING_DIMENSIONS` | No | `768` | Vector size (must match the Atlas index) |
| `VECTOR_INDEX_NAME` | No | `vector_index` | Atlas index name |

**`frontend/.env`** (optional)

| Variable | Default | What it does |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5001/api` | Where the frontend finds the backend |

---

## API

| Method | URL | Body | Returns |
|---|---|---|---|
| GET | `/api/health` | – | `{ "status": "ok" }` |
| POST | `/api/documents` | form-data `file` (`.pdf` `.txt` `.md`, max 10 MB) | The saved document (`201`) |
| GET | `/api/documents` | – | List of documents, newest first |
| DELETE | `/api/documents/:id` | – | `{ "ok": true }`. Also deletes the document's chunks. |
| POST | `/api/chat` | `{ "message": "...", "conversationId": null }` | `{ "answer", "sources", "steps", "conversationId" }` |
| POST | `/api/chat/stream` | same as above | Server-Sent Events: `meta`, `token`, `reset`, `step`, `done`, `error` |
| GET | `/api/conversations` | – | Recent conversations |
| GET / DELETE | `/api/conversations/:id` | – | One conversation / `{ "ok": true }` |

Errors come back as `{ "error": "message" }` with a matching status code (400, 404, 429 or 500).

---

## Current limits

- The assistant remembers only the last 20 messages of a conversation.
- Chat is limited to 20 messages per minute per IP, and each message to 4000 characters.
- Scanned PDFs (images only) can't be read, because there's no OCR. The upload is marked `failed`.
- Sources show the file name only, with no page number.
- There's no login. Don't expose the backend publicly with a real API key.

## Roadmap

- Login and per-user data

## Phase 2: database tools
- `pnpm --filter backend seed` loads sample users, products and orders (re-running resets them).
- The agent chooses between `search_documents` and read-only DB tools: `search_users`, `count_users`, `search_products`, `search_orders`, `order_stats`.

## Phase 3: more tools + memory
- New tools: `calculator` (sandboxed mathjs) and `web_search` (Tavily; set `TAVILY_API_KEY` in `backend/.env`, free key from tavily.com).
- Conversation memory: `POST /api/chat` accepts `conversationId`; `GET /api/conversations`, `GET /api/conversations/:id`, `DELETE /api/conversations/:id`. The Chat page has a conversation list and "New chat".

## Phase 4: streaming + agent steps + polish
- Answers stream in live (`POST /api/chat/stream`). The Chat page shows a collapsible "Used N tools" panel for each answer; the steps are saved with the conversation.
- Stop button (cancels the answer), "Try again" on failed answers, Copy button, and markdown rendering for answers.
- Friendly error messages for rate limits, timeouts and bad API keys, and a rate limit on the chat endpoints.
