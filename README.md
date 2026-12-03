# Agentic Knowledge Assistant (Agentic RAG POC)

MERN + LangChain (JS) + Google Gemini. pnpm workspace: `backend/` and `frontend/`.

## Setup
1. `pnpm install`
2. `backend/.env` (copy from `.env.example`): set `MONGODB_URI` and `GOOGLE_API_KEY`.
3. Create the Atlas Vector Search index (one-time, see below).
4. `pnpm dev:be` (http://localhost:5001) and `pnpm dev:fe` (http://localhost:5173).

## Atlas Vector Search index
Atlas UI → Database → `agentic_rag` → collection `chunks` (upload a document first so it exists, or create it empty) → Search Indexes → Create → **Vector Search** JSON editor, index name `vector_index`:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" }
  ]
}
```
`numDimensions` must match `EMBEDDING_DIMENSIONS` (default 768).

## Phase 1 API
- `GET /api/health`
- `POST /api/documents` (multipart `file`: pdf/txt/md) · `GET /api/documents` · `DELETE /api/documents/:id`
- `POST /api/chat` `{ "message": "..." }` → `{ answer, sources }`
