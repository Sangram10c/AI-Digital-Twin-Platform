<div align="center">

<img src="./apps/frontend/public/logo.png" width="88" alt="AI Digital Twin logo">

# AI Digital Twin Platform

**Ask questions about your codebase and trace the answers back to GitHub.**

[![Open homepage](https://img.shields.io/badge/Visit_homepage-2456E8?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-digital-twin-eta.vercel.app/)
[![Open workspaces](https://img.shields.io/badge/Open_workspaces-6842D8?style=for-the-badge&logo=github&logoColor=white)](https://ai-digital-twin-eta.vercel.app/workspaces)

[Live homepage](https://ai-digital-twin-eta.vercel.app/) &nbsp; &middot; &nbsp; [Your workspaces](https://ai-digital-twin-eta.vercel.app/workspaces) &nbsp; &middot; &nbsp; [Documentation](./docs/README.md) &nbsp; &middot; &nbsp; [Local setup](#local-setup)

[![CI](https://github.com/Sangram10c/AI-Digital-Twin-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/Sangram10c/AI-Digital-Twin-Platform/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

</div>

---

AI Digital Twin gives a team one place to explore the code, commits, pull requests and documentation behind a project. Connect a repository, search its indexed content and ask follow-up questions in a workspace. Open the cited files or discussions to verify an answer before acting on it.

> **First visit** · The workspace link opens sign-in if you are signed out. Create an account or sign in, then select a workspace. The first request may take longer when the hosted API wakes from inactivity.

## Try a repository walkthrough

1. **Choose a workspace.** Create one for your team or open one you already belong to.
2. **Connect GitHub.** Open **Integrations**, authorize access and select a repository you have permission to index.
3. **Check the sync.** Open **Repositories** and wait for indexing. Review the **Knowledge Base** to see what is available.
4. **Ask a focused question.** Open **AI Chat** from the repository and confirm its name in the chat header. Choose a configured model.
5. **Follow the evidence.** Open a source reference, then use **Timeline** to check when the relevant code changed.

| Try asking                                            | Where to verify the answer                                 |
| ----------------------------------------------------- | ---------------------------------------------------------- |
| Where does this API reject expired sessions?          | The cited authentication guard or strategy                 |
| What changed in the last pull request touching login? | The pull request diff and timeline                         |
| Which files need to change to add a new provider?     | Search results for the provider registry and configuration |

Answers depend on the selected scope and the latest successful sync. If a recent change is missing, check the indexed branch and sync status first.

## Explore the workspace

| Area                      | What you can do                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Dashboard                 | Review repository health, indexed knowledge and recent conversations.                            |
| Repositories and Timeline | Inspect connected repositories, track sync status and explore engineering history.               |
| Hybrid Search             | Combine exact terms such as function names with semantic matches for related concepts.           |
| Knowledge Base            | Inspect the content available for retrieval and identify gaps in indexing.                       |
| AI Chat                   | Ask questions across repositories or focus on one, inspect references and revisit conversations. |
| Analytics and Insights    | Review search activity, AI usage and indexing health.                                            |
| Workspace Settings        | Manage integrations, provider credentials, members and roles according to your permissions.      |

## How a question becomes an answer

```mermaid
flowchart LR
    GH[GitHub] -->|Sync and webhooks| API[NestJS API]
    API --> Q[Redis and BullMQ]
    Q --> W[Indexing workers]
    W -->|Chunks and embeddings| DB[(PostgreSQL and pgvector)]
    UI[Next.js workspace] -->|Question and scope| API
    API -->|Search| DB
    DB -->|Ranked matches| API
    API -->|Prompt and context| AI[Selected AI provider]
    AI -->|Response| API
    API -->|Answer and references| UI
```

**Indexing** runs in background jobs. The platform splits content into searchable chunks, generates embeddings and stores them alongside source metadata. **Retrieval** uses the workspace and repository scope to find relevant material. The selected model receives the question and retrieved context so the UI can present an answer alongside its sources.

### AI providers and privacy

The [workspace provider catalog](./apps/backend/src/modules/ai-knowledge/providers/workspace-providers.ts) includes Google Gemini, OpenAI, Anthropic Claude, Groq, OpenRouter, Hugging Face, Cloudflare, xAI, DeepSeek, Mistral and Ollama. Availability depends on server configuration, provider access and model availability.

- **Platform access** uses providers configured by the operator.
- **Workspace access** lets authorized users connect a provider under **Workspace Settings → AI Providers**, verify a key and select the workspace provider in chat. Disconnect it from the same page.
- **Billing** follows the selected API account. Verification and chat may incur charges. Workspace usage counts describe activity recorded here, not the provider account's remaining balance.
- **Private code** can appear in prompts sent to the selected provider. Confirm your team's data-sharing policy before connecting a private repository. Keep keys on the server and out of Git.

## Technology and repository map

| Location                                               | Responsibilities                                                       | Main technologies                                                    |
| ------------------------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [apps/frontend](./apps/frontend)                       | Web UI, navigation, chat and client state                              | Next.js 16, React, TypeScript, Tailwind CSS, TanStack Query, Zustand |
| [apps/backend](./apps/backend)                         | API, authentication, workspace permissions, ingestion and AI retrieval | NestJS, Prisma, JWT, BullMQ                                          |
| [Database schema](./apps/backend/prisma/schema.prisma) | Users, sessions, workspaces, repositories and knowledge                | PostgreSQL, pgvector, pg_trgm                                        |
| [packages](./packages)                                 | Shared packages and configuration                                      | npm workspaces                                                       |
| [scripts](./scripts) · [infra](./infra)                | Development tools, checks and infrastructure                           | Node.js, Docker Compose                                              |
| [docs](./docs)                                         | Design, API, security and deployment references                        | Markdown                                                             |

## Local setup

Use **Node.js 22.12+**, **npm 10+**, Git and Docker Compose v2. Run commands from the repository root. The workspace install guard blocks dependency installation inside an individual app.

### 1. Clone and install

```sh
git clone https://github.com/Sangram10c/AI-Digital-Twin-Platform.git
cd AI-Digital-Twin-Platform
npm ci
```

### 2. Configure the environment

For a fresh checkout, copy the examples with PowerShell. On macOS or Linux, use `cp` in place of `Copy-Item`. Preserve existing local files if you already have them.

```powershell
Copy-Item .env.example .env
Copy-Item apps/backend/.env.example apps/backend/.env
```

Review the [root example](./.env.example) and [backend example](./apps/backend/.env.example). Keep the database URL consistent across both files so Prisma and the API target the same database.

| Setting                                                       | Local configuration                                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                | Use the example URL for the Compose database on port 5432.                                                                |
| `REDIS_URL`                                                   | `redis://localhost:6379/0`                                                                                                |
| `BACKEND_PORT` · `CORS_ORIGIN`                                | `4000` and `http://localhost:3000`. Match the actual browser origin if you change ports.                                  |
| `JWT_SECRET`                                                  | Generate a private signing secret.                                                                                        |
| `OAUTH_TOKEN_ENCRYPTION_KEY` · `AI_CREDENTIAL_ENCRYPTION_KEY` | Generate separate stable secrets. Changing them can prevent decryption of stored credentials.                             |
| `GITHUB_CLIENT_ID` · `GITHUB_CLIENT_SECRET`                   | Credentials for your GitHub OAuth app. Set its local callback to `http://localhost:4000/api/v1/github/callback`.          |
| `GITHUB_WEBHOOK_SECRET`                                       | Use the same independently generated secret in GitHub and the backend for webhook verification.                           |
| `AI_DEFAULT_PROVIDER` · `EMBEDDING_PROVIDER`                  | Configure the provider and its credentials. Mock embeddings are for development. Reindex after changing embedding models. |

Generate each local secret separately with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

The frontend defaults to the local API. To override it, set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL` and `NEXT_PUBLIC_APP_URL` in `apps/frontend/.env.local`. Values prefixed with `NEXT_PUBLIC_` are visible to browsers.

### 3. Start infrastructure and apply migrations

```sh
docker compose up -d --wait
npm run db:generate
npm run db:migrate:deploy --workspace apps/backend
npm run dev
```

Compose starts PostgreSQL and Redis. The development command starts both apps. For an existing PostgreSQL installation, check that the extension versions required by the [initial migration](./apps/backend/prisma/migrations/0_init/migration.sql) are available.

| Local endpoint                                                | Purpose                      |
| ------------------------------------------------------------- | ---------------------------- |
| [localhost:3000](http://localhost:3000)                       | Homepage                     |
| [localhost:3000/workspaces](http://localhost:3000/workspaces) | Workspace selector           |
| [localhost:4000/api/docs](http://localhost:4000/api/docs)     | Swagger UI when enabled      |
| [localhost:4000/v1/live](http://localhost:4000/v1/live)       | API liveness                 |
| [localhost:4000/v1/ready](http://localhost:4000/v1/ready)     | Database and Redis readiness |

### Development commands

| Command                                        | Purpose                                             |
| ---------------------------------------------- | --------------------------------------------------- |
| `npm run dev:frontend` · `npm run dev:backend` | Run one app at a time                               |
| `npm run lint` · `npm run typecheck`           | Check code quality and TypeScript                   |
| `npm test` · `npm run test:e2e`                | Run unit tests or frontend browser tests            |
| `npm run build`                                | Build both production apps                          |
| `npm run db:migrate` · `npm run db:studio`     | Create development migrations or inspect local data |
| `docker compose down`                          | Stop local infrastructure and retain named volumes  |

## Deployment

The hosted project uses **Vercel** for the Next.js frontend, **Render** for the NestJS backend, **Neon** for PostgreSQL and **Aiven Valkey** for Redis-compatible queues and caching.

- **Frontend** · Set the project root to `apps/frontend`, make the repository lockfile available and point the public API URL at the backend including `/api/v1`. Web Analytics is integrated in the root layout.
- **Backend** · Configure server secrets, the exact frontend origin, OAuth redirects and the public webhook destination. Use the managed database and TLS-enabled cache URLs. Verify readiness and check that queued sync jobs complete.
- **Database** · Apply committed migrations against the intended database with `npm run db:migrate:deploy --workspace apps/backend`. Keep local and hosted credentials separate.

## Further reading

[Documentation index](./docs/README.md) · [Architecture](./docs/05-system-architecture/02-high-level-architecture.md) · [GitHub integration](./docs/05-system-architecture/06-github-integration-flow.md) · [AI retrieval](./docs/05-system-architecture/08-ai-rag-architecture.md) · [Backend commands](./apps/backend/COMMANDS.md)

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the contribution workflow and [SECURITY.md](./SECURITY.md) for reporting vulnerabilities privately.

Released under the [MIT license](./LICENSE).
