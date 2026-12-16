# Implementation Plan: Admin, Testing, Documentation & Production Readiness

**Feature**: 004-admin-testing-docs-production  
**Date**: 2026-10-26  
**Classification**: LARGE (Score: 8)

---

## Technical Context

### Existing Architecture (Verified)

| Component             | Location                                       | Status                                                       |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| AdminModule           | `apps/backend/src/modules/admin/`              | Empty shell — controller/service have no logic               |
| AdminController       | `admin.controller.ts`                          | 9 lines, no endpoints                                        |
| AdminService          | `admin.service.ts`                             | 5 lines, no methods                                          |
| AnalyticsService      | `modules/analytics/analytics.service.ts`       | Full — 10 methods including `getPlatform()` (ADMIN only)     |
| UsersService          | `modules/users/users.service.ts`               | `findAll()` with pagination implemented                      |
| UsersController       | `modules/users/users.controller.ts`            | `GET /users` with `@Roles(ADMIN)` guard                      |
| WorkspacesService     | `modules/workspaces/workspaces.service.ts`     | Full — workspace CRUD and membership                         |
| HealthService         | `modules/health/health.service.ts`             | `getHealth()`, `getReady()`, `getLive()`                     |
| RolesGuard            | `common/guards/roles.guard.ts`                 | Implemented — reads `user.role` from request                 |
| @Roles decorator      | `common/decorators/roles.decorator.ts`         | `SetMetadata('roles', roles)`                                |
| AuditLog model        | `prisma/schema.prisma`                         | Exists — linked to User and Workspace                        |
| BackgroundJob model   | `prisma/schema.prisma`                         | Exists — linked to Workspace                                 |
| PrismaService         | `database/prisma.service.ts`                   | Injectable                                                   |
| Frontend AdminService | `apps/frontend/src/services/admin.service.ts`  | Only health/ready probes — no admin API calls                |
| Frontend Admin Page   | `apps/frontend/src/app/(admin)/admin/page.tsx` | Uses workspace-scoped analytics; missing platform-admin data |
| Frontend Test Script  | `apps/frontend/package.json`                   | `echo "No frontend unit tests configured"` — placeholder     |

### Prisma Model Count (Actual)

Schema has models for: User, Session, RefreshToken, OAuthToken, Workspace, WorkspaceSettings, WorkspaceMember, GitProvider, ConnectedAccount, WebhookEvent, SyncHistory, Repository, Branch, Commit, PullRequest, Review, Issue, Release, Tag, RepositoryContributor, RepositoryStatistics, KnowledgeSource, Documentation, KnowledgeChunk, Embedding, Citation, Conversation, Message, AIResponse, ConversationMemory, PinnedConversation, SearchHistory, SavedSearch, SearchCache, Notification, NotificationPreference, AuditLog, AnalyticsSnapshot, BackgroundJob, HeuristicMetadata, RepositoryDigest, ModuleDigest, PullRequestDigest, DocumentationDigest, ReleaseDigest, DigestChecksum, AIAnalysis, ProviderExecution, ProviderFailure, AIExecutionLog = **52 models** (CURRENT_STATUS.md incorrectly states 43).

### CI Issues Identified

- `test.yml` runs `npm run test -- --coverage` for both frontend and backend; frontend exits 0 with echo placeholder
- `ci.yml` E2E job only runs on `push` to `main` (misses PRs on develop)
- E2E job has no Postgres/Redis services — backend would fail to start
- No prisma migrate validation step in any workflow
- No frontend unit test step in ci.yml

---

## Constitution Check

| Principle                             | Compliance                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| I — Existing Architecture First       | ✅ Admin reuses AnalyticsService, UsersService, WorkspacesService, HealthService  |
| II — Clear Domain Boundaries          | ✅ AdminModule imports from domain modules; no logic duplication                  |
| III — Data/Repository Isolation       | ✅ Admin endpoints are platform-scoped, not workspace-scoped; isolation preserved |
| IV — Database Integrity               | ✅ No schema changes; existing models used read-only                              |
| V — AI/RAG Separation                 | ✅ Not affected                                                                   |
| VI — Provider Independence            | ✅ Not affected                                                                   |
| VII — Deterministic Before Generative | ✅ Admin metrics are aggregated DB counts, not AI                                 |
| VIII — Security by Default            | ✅ @Roles(ADMIN) applied at controller class level; backend is enforcer           |
| IX — Testable Software                | ✅ New tests added for admin, auth, workspace isolation, E2E                      |
| X — Observable                        | ✅ Structured logging in admin service                                            |
| XI — Performance                      | ✅ Pagination on all list endpoints                                               |
| XII — Minimal Complexity              | ✅ Admin reuses existing services; no new framework                               |
| XIII — Backward Compatibility         | ✅ Adding endpoints only; no changes to existing APIs                             |
| XIV — Documentation                   | ✅ Correcting documentation, not creating unnecessary new docs                    |
| XV — Honest Completion                | ✅ Will verify all checks before declaring complete                               |

---

## Architecture Design

### Part A: Admin Backend

**Strategy**: AdminController delegates to existing services. AdminService adds platform-level aggregation not covered by analytics (user counts, workspace counts, audit logs).

**Admin Module Dependencies**:

```
AdminModule imports:
  - AnalyticsModule (for provider/job metrics)
  - UsersModule (for user list)
  - WorkspacesModule (for workspace list)
  - HealthModule (for system health)
  - DatabaseModule (for AuditLog, BackgroundJob via PrismaService)
```

**Endpoints**:

```
GET /api/v1/admin/overview          → platform counts (users, workspaces, repos, jobs)
GET /api/v1/admin/users             → paginated users (delegates to UsersService.findAll)
GET /api/v1/admin/workspaces        → paginated workspaces (new AdminService method)
GET /api/v1/admin/jobs              → job stats (new AdminService method, platform-wide)
GET /api/v1/admin/providers         → provider metrics (delegates to AnalyticsService.getPlatform)
GET /api/v1/admin/audit-logs        → paginated audit logs (new AdminService method)
GET /api/v1/admin/health            → system health (delegates to HealthService.getHealth)
```

**Authorization**: `@Roles(UserRole.ADMIN)` applied at the **class** level on `AdminController`, with `@UseGuards(RolesGuard)`. JwtAuthGuard is the global guard — AdminController is NOT public.

### Part B: Frontend Admin Connectivity

**Admin Service Extensions** (`admin.service.ts`):

- `getOverview()` → `GET /api/v1/admin/overview`
- `getAdminWorkspaces(page, limit)` → `GET /api/v1/admin/workspaces`
- `getAdminJobs()` → `GET /api/v1/admin/jobs`
- `getAdminProviders()` → `GET /api/v1/admin/providers`
- `getAuditLogs(page, limit)` → `GET /api/v1/admin/audit-logs`

**Admin Page Update**: Replace workspace-scoped analytics calls with admin API calls. Show platform totals in overview section.

### Part C: Frontend Testing (Vitest)

**Framework Choice**: Vitest + @testing-library/react + jsdom  
**Rationale**: Next.js 15+ App Router has known issues with Jest's CJS transform. Vitest with ESM native support + `@vitejs/plugin-react` is the recommended community choice for Next.js App Router.

**Configuration**:

- `vitest.config.ts` at `apps/frontend/`
- `setupTests.ts` with `@testing-library/jest-dom` matchers
- Test files: `src/**/*.test.tsx`
- `package.json` `test` script: `vitest run`
- `test:watch` script: `vitest`

**Test Coverage Areas** (10 test suites):

1. `auth-form.test.tsx` — login/register form validation
2. `workspace-selector.test.tsx` — workspace list rendering, empty state
3. `dashboard.test.tsx` — loading skeleton, empty state
4. `repository-list.test.tsx` — repo cards, import button
5. `search.test.tsx` — search input, result rendering
6. `chat-message.test.tsx` — message rendering, markdown
7. `citations.test.tsx` — citation link rendering
8. `timeline.test.tsx` — timeline item rendering
9. `admin-guard.test.tsx` — admin layout role check
10. `knowledge-page.test.tsx` — knowledge list rendering

### Part D: Backend Test Expansion

**New Unit Tests**:

- `identity.service.spec.ts` additions: refresh rotation invalidates old token, logout revokes session
- `admin.controller.spec.ts`: ADMIN role accepted, USER role rejected (403)
- `webhook.service.spec.ts`: valid HMAC passes, tampered signature rejected

**New E2E Tests**:

- `admin.e2e-spec.ts`: admin RBAC (login as admin, access admin endpoints; login as user, get 403)
- `workspace-isolation.e2e-spec.ts`: User A cannot see User B's workspace data

### Part E: CI Workflow Fixes

**ci.yml Changes**:

1. Replace frontend `npm run test` with `npm run test -- --coverage` (after Vitest configured)
2. Add `prisma migrate status` step in test job
3. E2E job: add Postgres + Redis services
4. E2E job: change trigger from `push to main only` → also `pull_request to develop`

**test.yml Consolidation**:

- test.yml currently duplicates ci.yml's test job for PRs; ensure no double billing
- Add frontend Vitest step with coverage

### Part F: Security Verified Items

Based on codebase inspection:

1. **JWT Guard** — Global in app, `@Public()` decorator excludes public routes ✅
2. **Refresh rotation** — Verify old token is revoked (`revokedAt` set) before issuing new
3. **Admin role check** — Backend `RolesGuard` enforces; frontend redirect is UX-only ✅
4. **CORS** — `corsOrigin` from config; needs explicit production origin (not `*`)
5. **Rate limiting** — ThrottlerModule global ✅
6. **Webhook signatures** — Verify `signatureValid` check enforced before processing
7. **Password hash exposure** — Verify `passwordHash` excluded from all `SELECT` projections
8. **Sensitive logging** — Verify `redact` includes `authorization` header ✅ (in main.ts)

### Part G: Production Deployment

**Docker Compose Production** (`infra/docker/docker-compose.prod.yml`):

- backend service with health check
- frontend service
- postgres with volume
- redis with volume
- No dev mounts, no hot reload

**Deployment Runbook** (`docs/deployment/PRODUCTION_RUNBOOK.md`):

1. Environment variables
2. Database migration procedure
3. Backup/restore
4. TLS/Nginx configuration
5. Health checks
6. Startup/shutdown
7. Rollback

### Part H: Documentation Fixes

**Files to Update**:

- `CURRENT_STATUS.md`: model count 43 → 52, backend 0% → meaningful %, Phase 14 "Next" → "In Progress", date updated
- `apps/frontend/README.md`: Replace Create Next App boilerplate
- `ROADMAP.md`: Align with CURRENT_STATUS.md
- `CHANGELOG.md`: Add Phase 14 and Phase 15 entries

---

## Implementation Order

```
Phase 0: Read & verify existing code  [DONE - inspection complete]
Phase 1: Admin DTOs and Service methods
Phase 2: Admin Controller endpoints
Phase 3: AdminModule imports/wiring
Phase 4: Frontend admin.service.ts extensions
Phase 5: Frontend admin page update
Phase 6: Vitest setup (config, deps, setupTests)
Phase 7: Frontend component tests (10 suites)
Phase 8: Backend unit test additions
Phase 9: Backend E2E test additions
Phase 10: CI workflow fixes
Phase 11: Security targeted fixes
Phase 12: Production Docker + runbook
Phase 13: Documentation corrections
Phase 14: Final verification (lint, typecheck, test, build)
```

---

## Risk Assessment

| Risk                                                          | Likelihood | Mitigation                                                                           |
| ------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| AdminModule circular imports                                  | Low        | Use forwardRef or restructure imports                                                |
| Vitest incompatible with Next.js App Router server components | Medium     | Test server/client components separately; use jest-environment-jsdom for client only |
| E2E tests flaky without real GitHub                           | Low        | E2E avoids GitHub OAuth; uses fixture-based auth                                     |
| Prisma client not generated in Vitest                         | Low        | Import Prisma types only in backend; frontend has no Prisma dependency               |
| CI double-run between ci.yml and test.yml                     | Known      | Add `if` conditions or merge duplicate steps                                         |
