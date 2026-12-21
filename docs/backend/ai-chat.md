# AI Chat & Conversations — Architecture & Implementation

> Phase 12 of the AI Digital Twin Platform introduces a conversational AI engine grounded in workspace codebases, powered by the Phase 11 Hybrid RAG retrieval pipeline and multi-provider AI engine.

---

## Workspace AI keys

Owners can connect one key per provider in **Settings > AI Providers**. The list includes Gemini, OpenAI, Claude, Groq, OpenRouter, Hugging Face, Cloudflare Workers AI, Ollama Cloud, xAI, DeepSeek and Mistral. Cloudflare also requires an account ID. Use the provider's own key and a chat model that supports JSON responses. Each connected provider appears in AI Chat. Platform credentials remain separate.

### Deployment

1. Generate a unique random `AI_CREDENTIAL_ENCRYPTION_KEY` in the backend secret manager. Use at least 32 random bytes encoded as hex or base64. Keep it stable and private across backend instances. Losing or replacing it requires owners to reconnect their keys. Never expose it to the frontend.
2. From the repository root, run `npm --prefix apps/backend run db:generate` before building. Apply the Prisma migrations using `npm --prefix apps/backend run db:migrate:deploy` on a database already managed by Prisma Migrate. For a deployment initialized with `db push`, check the migration history and baseline first. Apply both credential migrations in order. The second migration preserves existing Gemini keys.
3. Deploy the backend and frontend over HTTPS. Keep request bodies and provider authentication headers out of proxy logs and monitoring tools.

### Connect and verify

1. Choose a project in [Google AI Studio](https://aistudio.google.com/projects). Check its [API billing and quota](https://aistudio.google.com/docs/billing) before sharing access. Create a dedicated [API key](https://aistudio.google.com/apikey) for this workspace.
2. As owner, paste the key and click **Verify & connect**. A small generation request tests model access before saving. The test can consume quota. A saved key does not establish a paid tier.
3. In AI Chat, choose **Gemini (workspace)** and send a short prompt. All members can charge requests to this Google project. Chat sends the prompt, history and relevant retrieved context to Google. The application does not impose a monetary spending cap.
4. To rotate, verify a replacement key before revoking the old key at Google. **Disconnect** removes the saved copy. Revoke it at Google separately. Transferring or deleting the workspace also removes its credential.

GET /api/v1/workspaces/:workspaceId/ai-keys returns member-visible connection status and usage. Owners can PUT a JSON apiKey with optional model and account to the same path followed by /:provider or DELETE that connection. Workspace requests use the workspace- prefix and never retry with platform credentials. Token counters include successful chats with reported usage since the migration or most recent key replacement. Verification, external usage and unreported usage are excluded. Disconnect removes the counter.

## 1. Architecture Overview

The Chat module (`apps/backend/src/modules/chat`) serves as the conversational orchestration layer:

```
                  ┌─────────────────────────────────────┐
                  │           Client / UI               │
                  └──────────────────┬──────────────────┘
                                     │ HTTP / SSE
                                     ▼
                  ┌─────────────────────────────────────┐
                  │           ChatController            │
                  │   - JwtAuthGuard                    │
                  │   - GithubWorkspaceGuard (RBAC)     │
                  └──────────────────┬──────────────────┘
                                     │
                     ┌───────────────┴───────────────┐
                     │                               │
                     ▼                               ▼
       ┌─────────────────────────────┐ ┌───────────────────────────┐
       │     ConversationService     │ │     ChatStreamService     │
       │  (Conversations & Messages) │ │       (SSE Stream)        │
       └─────────────┬───────────────┘ └─────────────┬─────────────┘
                     │                               │
                     ▼                               ▼
       ┌───────────────────────────────────────────────────────────┐
       │             ConversationOrchestratorService               │
       │                  (10-Step RAG Pipeline)                   │
       └──────┬──────────────────────┬──────────────────────┬──────┘
              │                      │                      │
              ▼                      ▼                      ▼
┌────────────────────────┐ ┌───────────────────┐ ┌──────────────────────┐
│     SearchService      │ │   PromptBuilder   │ │  AiProviderFallback  │
│    (Hybrid RAG 10)     │ │   & TokenBudget   │ │  (Groq, OpenAI, etc) │
└────────────────────────┘ └───────────────────┘ └──────────────────────┘
              │                                             │
              ▼                                             ▼
┌────────────────────────┐                      ┌──────────────────────┐
│ CitationBuilderService │                      │ AiRequestLoggingSvc  │
│  (DB Persist & Dedupe) │                      │ (Telemetry & Cost)   │
└────────────────────────┘                      └──────────────────────┘
```

---

## 2. 10-Step Conversational Pipeline Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Controller as ChatController
    participant Guard as GithubWorkspaceGuard
    participant Orch as ConversationOrchestratorService
    participant ConvSvc as ConversationService
    participant Search as SearchService (Hybrid RAG)
    participant Prompt as PromptBuilderService
    participant AI as AiProviderFallbackService
    participant Cit as CitationBuilderService
    participant Log as AiRequestLoggingService

    User->>Controller: POST /api/v1/chat
    Controller->>Guard: Verify Workspace Permission (READ_WORKSPACE)
    Guard-->>Controller: Authorized
    Controller->>Orch: chat(request)
    Orch->>ConvSvc: Create or Resolve Conversation & Auto-Title
    Orch->>ConvSvc: Persist User Message
    Orch->>ConvSvc: Load Bounded History (max 10 msgs)
    Orch->>Search: Hybrid Retrieval (Top-K Chunks)
    Search-->>Orch: RankedSearchHit[]
    Orch->>Prompt: Build Grounded System + User Prompt (Token Budgeted)
    Prompt-->>Orch: BuiltPrompt
    Orch->>AI: generateWithFallback(prompt)
    AI-->>Orch: Raw Provider Text (or Fallback Model)
    Orch->>ConvSvc: Persist Assistant Message
    Orch->>Log: Persist AIResponse (latency, raw payload)
    Orch->>Cit: Persist Citations (Metadata JSON format)
    Orch->>Log: Log ModelUsage & PromptHistory (async fire-and-forget)
    Orch-->>Controller: Formatted ChatResponse
    Controller-->>User: HTTP 200 JSON Response
```

---

## 3. Streaming Protocol (Server-Sent Events)

Endpoints:

- `POST /api/v1/chat/stream` (JSON body)
- `GET /api/v1/chat/stream?query=...&workspaceId=...` (EventSource compatible)

### Event Types

| Event       | Data Structure        | Description                                           |
| ----------- | --------------------- | ----------------------------------------------------- |
| `delta`     | `string`              | Incremental word/token deltas                         |
| `citations` | `CitationRef[]`       | Full array of source citations                        |
| `done`      | `ChatResponse`        | Complete response with token usage & latency metadata |
| `error`     | `{ message: string }` | Structured error if processing fails                  |

---

## 4. Conversation Memory

The `MemoryService` (`apps/backend/src/modules/memory`) stores durable, high-importance items attached to conversations.

- **Selective Storage:** Only curated knowledge snippets or user directives are saved (not entire conversation logs).
- **TTL / Expiration:** Records with `expiresAt` past `now()` are automatically excluded from active retrieval.
- **Scoping & Security:** Every memory is bound to a single `conversationId` and validated against unauthorized cross-conversation access.

---

## 5. Citations Format & Storage

Citations link AI statements directly to underlying source chunks. Extra client attributes (`index`, `documentationId`, `filePath`, etc.) are safely packed into the `metadata` JSON field:

```json
{
  "index": 1,
  "knowledgeChunkId": "uuid-1234",
  "knowledgeSourceId": "uuid-5678",
  "documentationId": "uuid-9012",
  "repositoryId": "uuid-3456",
  "repositoryName": "org/my-repo",
  "filePath": "src/auth/auth.service.ts",
  "title": "Auth Module",
  "excerpt": "const token = sign(payload, secret, { expiresIn: '1h' });",
  "relevanceScore": 0.94
}
```

---

## 6. Security & Multi-Tenancy Isolation

1. **Workspace Boundary:** Handled by `GithubWorkspaceGuard` verifying workspace membership and RBAC (`READ_WORKSPACE`).
2. **User Ownership (IDOR Prevention):** `ConversationService` enforces `conversation.userId === developer.id` on all read/update/delete/pin operations.
3. **Repository Scope:** Search queries filter by authorized `workspaceId` and optional `repositoryIds`.
4. **Sanitized Telemetry:** Prompts and responses are sanitized; API keys and secrets are never persisted in logs or database tables.

---

## 7. API Endpoints Reference

### Chat Endpoints

- `POST /api/v1/chat` — Synchronous chat grounded in codebase knowledge.
- `POST /api/v1/chat/stream` — SSE streaming chat (POST with JSON body).
- `GET /api/v1/chat/stream` — SSE streaming chat (GET with query params for browser EventSource).

### Conversation Management Endpoints

- `GET /api/v1/chat/conversations` — List user conversations in workspace (paginated).
- `GET /api/v1/chat/conversations/:id` — Get conversation details with full message history.
- `GET /api/v1/chat/conversations/:id/messages` — Get paginated message list for a conversation.
- `PATCH /api/v1/chat/conversations/:id` — Rename conversation title.
- `DELETE /api/v1/chat/conversations/:id` — Soft-delete conversation.
- `POST /api/v1/chat/conversations/:id/pin` — Pin conversation for quick access.
- `DELETE /api/v1/chat/conversations/:id/pin` — Unpin conversation.

---

## 8. Error Handling Strategy

| Error Scenario                   | HTTP Status             | Response Handling         |
| -------------------------------- | ----------------------- | ------------------------- |
| Invalid UUID format              | 400 Bad Request         | ValidationPipe            |
| Unauthorized Workspace           | 403 Forbidden           | GithubWorkspaceGuard      |
| Unauthorized Conversation Access | 403 Forbidden           | Ownership Assertion       |
| Conversation Not Found           | 404 Not Found           | NotFoundException         |
| All AI Providers Unavailable     | 503 Service Unavailable | Fallback exhaustion check |
| Streaming Provider Failure       | SSE `error` Event       | Clean disconnect          |
