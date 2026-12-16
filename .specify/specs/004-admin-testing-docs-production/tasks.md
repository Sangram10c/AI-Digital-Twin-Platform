# Tasks: Admin, Testing, Documentation & Production Readiness

**Feature**: 004-admin-testing-docs-production  
**Generated**: 2026-10-26  
**Total Tasks**: 58

---

## Phase 1: Setup & Foundational

- [ ] T001 Update `.specify/feature.json` to point to `specs/004-admin-testing-docs-production`
- [ ] T002 Verify Prisma model count in schema.prisma (search for `model ` declarations)
- [ ] T003 [P] Read existing `apps/backend/src/modules/admin/admin.module.ts` to prepare import additions

---

## Phase 2: Admin Backend (US1)

### DTOs

- [ ] T004 [US1] Create `apps/backend/src/modules/admin/dto/admin-overview.dto.ts` — `AdminOverviewDto` with `totalUsers`, `totalWorkspaces`, `totalRepositories`, `totalJobs`, `totalKnowledgeChunks`, `generatedAt`
- [ ] T005 [US1] Create `apps/backend/src/modules/admin/dto/admin-workspaces.dto.ts` — `AdminWorkspaceItemDto` and `PaginatedAdminWorkspacesDto`
- [ ] T006 [US1] Create `apps/backend/src/modules/admin/dto/admin-jobs.dto.ts` — `AdminJobsDto` with counts by status (pending, running, completed, failed)
- [ ] T007 [US1] Create `apps/backend/src/modules/admin/dto/admin-audit-log.dto.ts` — `AdminAuditLogItemDto`, `AdminAuditLogQueryDto` (page, limit, userId, workspaceId, action), `PaginatedAuditLogDto`
- [ ] T008 [US1] Create `apps/backend/src/modules/admin/dto/admin-users-query.dto.ts` — `AdminUsersQueryDto` extending `ListUsersQueryDto`
- [ ] T009 [US1] Update `apps/backend/src/modules/admin/dto/index.ts` to export all new DTOs

### Service

- [ ] T010 [US1] Implement `AdminService` in `apps/backend/src/modules/admin/admin.service.ts`:
  - Inject `PrismaService`, `AnalyticsService`, `UsersService`, `HealthService`
  - `getPlatformOverview(): Promise<AdminOverviewDto>` — DB counts via `prisma.$transaction([user.count, workspace.count, repository.count, backgroundJob.count, knowledgeChunk.count])`
  - `getPlatformWorkspaces(page, limit)` — paginated workspaces with owner info
  - `getPlatformJobs(page, limit)` — paginated BackgroundJob records with status filter
  - `getPlatformAuditLogs(query: AdminAuditLogQueryDto)` — paginated AuditLog records
  - `getPlatformJobStats()` — counts grouped by status
  - All methods use structured logger

### Controller

- [ ] T011 [US1] Implement `AdminController` in `apps/backend/src/modules/admin/admin.controller.ts`:
  - Apply `@ApiTags('admin')`, `@ApiBearerAuth('JWT')`, `@Controller({ path: 'admin', version: '1' })`, `@UseGuards(RolesGuard)`, `@Roles(UserRole.ADMIN)` at class level
  - `GET /admin/overview` → `adminService.getPlatformOverview()`
  - `GET /admin/users` → `usersService.findAll(query)` (delegates to existing service)
  - `GET /admin/workspaces` → `adminService.getPlatformWorkspaces(page, limit)`
  - `GET /admin/jobs` → `adminService.getPlatformJobStats()`
  - `GET /admin/jobs/list` → `adminService.getPlatformJobs(page, limit)`
  - `GET /admin/providers` → `analyticsService.getPlatform()` (already ADMIN-protected)
  - `GET /admin/audit-logs` → `adminService.getPlatformAuditLogs(query)`
  - `GET /admin/health` → `healthService.getHealth()`
  - Swagger `@ApiOperation`, `@ApiResponse` on each endpoint
  - `@ApiResponse({ status: 403, description: 'Admin role required' })`

### Module Wiring

- [ ] T012 [US1] Update `apps/backend/src/modules/admin/admin.module.ts`:
  - Imports: `AnalyticsModule`, `UsersModule`, `WorkspacesModule`, `HealthModule`
  - Providers: `AdminService`, `UsersService`, `AnalyticsService`, `HealthService`
  - Use `forwardRef` only if circular dependency detected

- [ ] T013 [US1] Register `AdminModule` in `apps/backend/src/app.module.ts` imports array (it is currently missing — only the empty shell exists)

---

## Phase 3: Frontend Admin Connectivity (US2)

- [ ] T014 [P] [US2] Extend `apps/frontend/src/services/admin.service.ts`:
  - Add `AdminOverview` interface (matching backend DTO)
  - Add `getOverview(): Promise<AdminOverview>` → `GET /api/v1/admin/overview`
  - Add `getAdminWorkspaces(page?, limit?)` → `GET /api/v1/admin/workspaces`
  - Add `getAdminJobStats()` → `GET /api/v1/admin/jobs`
  - Add `getAdminProviders()` → `GET /api/v1/admin/providers`
  - Add `getAuditLogs(page?, limit?)` → `GET /api/v1/admin/audit-logs`
  - Add `getAdminHealth()` → `GET /api/v1/admin/health`
  - Remove hardcoded `baseURL` overrides — use the standard `api` instance

- [ ] T015 [US2] Update `apps/frontend/src/app/(admin)/admin/page.tsx`:
  - Replace `analyticsService.getJobs(workspaceId)` with `adminService.getAdminJobStats()`
  - Replace `analyticsService.getAi(workspaceId)` with `adminService.getAdminProviders()`
  - Add `useQuery` for `adminService.getOverview()` — display total users, workspaces, repos
  - Remove dependency on `currentWorkspace` for admin data (admin is platform-scoped)
  - Add platform overview stats section at top of page
  - Handle loading/error/empty states for all queries

- [ ] T016 [US2] Update `apps/frontend/src/features/admin/components/admin-workspaces-table.tsx`:
  - Accept new `adminWorkspaces` prop type (from admin API, not from workspace store)
  - Show member count, repo count, status per workspace
  - Update parent page to pass admin workspaces data

- [ ] T017 [US2] Verify `apps/frontend/src/app/(admin)/layout.tsx` has frontend role guard:
  - If user does not have ADMIN role, redirect to `/forbidden`
  - This is UX guard only — backend enforces actual security

---

## Phase 4: Vitest Setup (US3)

- [ ] T018 [US3] Install Vitest and testing dependencies in `apps/frontend/`:

  ```
  npm install --save-dev vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
  ```

- [ ] T019 [US3] Create `apps/frontend/vitest.config.ts`:

  ```typescript
  import { defineConfig } from 'vitest/config';
  import react from '@vitejs/plugin-react';
  import path from 'path';

  export default defineConfig({
    plugins: [react()],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      globals: true,
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  });
  ```

- [ ] T020 [US3] Create `apps/frontend/src/test/setup.ts`:

  ```typescript
  import '@testing-library/jest-dom';
  ```

- [ ] T021 [US3] Update `apps/frontend/package.json` scripts:
  - `"test": "vitest run"` (replace placeholder echo)
  - `"test:watch": "vitest"`
  - `"test:cov": "vitest run --coverage"`

---

## Phase 5: Frontend Component Tests (US3)

- [ ] T022 [P] [US3] Create `apps/frontend/src/features/auth/__tests__/auth-form.test.tsx`:
  - Test login form renders email/password fields
  - Test form validation: empty email shows error
  - Test form validation: invalid email shows error
  - Test submit calls auth service (mocked)
  - Mock `auth.service.ts`

- [ ] T023 [P] [US3] Create `apps/frontend/src/features/workspaces/__tests__/workspace-selector.test.tsx`:
  - Test renders workspace list from store
  - Test empty state renders "No workspaces" message
  - Test clicking workspace triggers navigation
  - Mock zustand workspace store

- [ ] T024 [P] [US3] Create `apps/frontend/src/features/dashboard/__tests__/dashboard.test.tsx`:
  - Test loading skeleton renders when `isLoading` is true
  - Test empty state renders when data is empty
  - Test metric cards render with data
  - Mock TanStack Query

- [ ] T025 [P] [US3] Create `apps/frontend/src/features/repositories/__tests__/repository-list.test.tsx`:
  - Test repository cards render with name, status
  - Test import button is visible when no repos
  - Test sync status badge renders
  - Mock repository service

- [ ] T026 [P] [US3] Create `apps/frontend/src/features/search/__tests__/search.test.tsx`:
  - Test search input renders
  - Test typing triggers debounced search (mock service)
  - Test result list renders with results
  - Test empty state when no results

- [ ] T027 [P] [US3] Create `apps/frontend/src/features/chat/__tests__/chat-message.test.tsx`:
  - Test user message renders correctly
  - Test assistant message renders markdown
  - Test streaming indicator renders
  - Mock message data

- [ ] T028 [P] [US3] Create `apps/frontend/src/features/chat/__tests__/citations.test.tsx`:
  - Test citation link renders with file path
  - Test citation line number shown when present
  - Test no citations renders nothing
  - Mock citation data

- [ ] T029 [P] [US3] Create `apps/frontend/src/features/timeline/__tests__/timeline.test.tsx`:
  - Test timeline item renders with correct date
  - Test empty timeline renders empty state
  - Test loading state renders skeleton
  - Mock timeline service

- [ ] T030 [P] [US3] Create `apps/frontend/src/features/admin/__tests__/admin-guard.test.tsx`:
  - Test admin layout redirects non-admin user
  - Test admin layout allows ADMIN role user
  - Mock auth store with user role

- [ ] T031 [P] [US3] Create `apps/frontend/src/features/knowledge/__tests__/knowledge-page.test.tsx`:
  - Test knowledge list renders items
  - Test empty state when no chunks
  - Test loading skeleton
  - Mock knowledge service

---

## Phase 6: Backend Unit Test Additions (US4)

- [ ] T032 [US4] Expand `apps/backend/src/modules/identity/identity.service.spec.ts`:
  - Add test: `refresh()` sets `revokedAt` on old refresh token before issuing new
  - Add test: `logout()` revokes session and refresh tokens
  - Add test: `login()` with unverified email throws UnauthorizedException
  - Mock PrismaService appropriately

- [ ] T033 [US4] Create `apps/backend/src/modules/admin/admin.controller.spec.ts`:
  - Test: `getOverview()` accessible with ADMIN role (mock RolesGuard)
  - Test: `getUsers()` accessible with ADMIN role
  - Test: `getWorkspaces()` accessible with ADMIN role
  - Test: verify controller methods call correct service methods
  - Use `@nestjs/testing` `Test.createTestingModule`

- [ ] T034 [US4] Create `apps/backend/src/modules/webhook/webhook.service.spec.ts` (if not exists) or add to existing:
  - Test: valid HMAC-SHA256 signature passes validation
  - Test: tampered body with valid signature fails
  - Test: missing signature header returns appropriate error
  - No real crypto calls needed — use known test vectors

- [ ] T035 [US4] Expand `apps/backend/src/modules/workspaces/workspaces.service.spec.ts`:
  - Add test: user can only access workspaces they are members of
  - Add test: non-member user gets NotFoundException on `findOne`
  - Existing tests should continue to pass

---

## Phase 7: Backend E2E Test Additions (US4)

- [ ] T036 [US4] Create `apps/backend/test/admin.e2e-spec.ts`:
  - Setup: create ADMIN user, create USER user
  - Test: ADMIN user can GET `/api/v1/admin/overview` → 200
  - Test: ADMIN user can GET `/api/v1/admin/users` → 200
  - Test: USER user gets 403 on `/api/v1/admin/overview`
  - Test: Unauthenticated request gets 401 on `/api/v1/admin/overview`
  - Use supertest with NestJS test app

- [ ] T037 [US4] Create `apps/backend/test/workspace-isolation.e2e-spec.ts`:
  - Setup: create UserA and UserB each with their own workspace
  - Test: UserA cannot GET UserB's workspace via `/api/v1/workspaces/:id`
  - Test: UserA cannot GET UserB's repositories
  - Test: UserA cannot GET UserB's conversations

- [ ] T038 [US4] Update `apps/backend/test/jest-e2e.json` if needed for new test environment

---

## Phase 8: CI Workflow Fixes (US5)

- [ ] T039 [US5] Update `.github/workflows/ci.yml` — test job:
  - Replace frontend `npm run test -- --coverage` with explicit `npm run test` (Vitest run exits non-zero on failure)
  - Add step: `prisma migrate status` (run with test DATABASE_URL)
  - Upload frontend coverage artifact alongside backend coverage

- [ ] T040 [US5] Update `.github/workflows/ci.yml` — E2E job:
  - Add `services:` block with Postgres and Redis (matching test job services)
  - Change `if: github.event_name == 'push' && github.ref == 'refs/heads/main'` to `if: github.event_name == 'push' || github.event_name == 'pull_request'`
  - Add backend startup step before Playwright runs (or use `wait-on`)
  - Add JWT_SECRET and DATABASE_URL env vars for E2E

- [ ] T041 [US5] Update `.github/workflows/test.yml`:
  - Split matrix: frontend step uses `npm run test` (Vitest), backend uses Jest
  - Add explicit failure annotation if frontend test returns non-zero
  - Add coverage upload for both

- [ ] T042 [US5] Update `.github/workflows/lint.yml`:
  - Verify frontend lint step uses correct ESLint config
  - Add `prisma validate` step

---

## Phase 9: Security Fixes (US6)

- [ ] T043 [US6] Verify `apps/backend/src/modules/identity/services/` refresh token rotation:
  - Read the refresh service — confirm `revokedAt` is set on old token before creating new
  - If not implemented: update `rotate()` method to set `revokedAt = new Date()` on old token

- [ ] T044 [US6] Verify OAuth state parameter validation in `apps/backend/src/modules/github/`:
  - Read GitHub OAuth callback handler
  - Confirm `state` parameter is validated against stored session/nonce
  - If missing: add CSRF state check

- [ ] T045 [US6] Review `apps/backend/src/modules/users/` user DTO projections:
  - Confirm `passwordHash` is NOT in any response DTO or select
  - `userListSelect` in users.service.ts already excludes `passwordHash` ✅ — document this

- [ ] T046 [US6] Review webhook signature enforcement in `apps/backend/src/modules/webhook/`:
  - Confirm `signatureValid === false` events are rejected (not processed)
  - If processor reads events without checking signatureValid: add guard

- [ ] T047 [US6] Review CORS configuration in `apps/backend/src/main.ts`:
  - Document that `corsOrigin` must be set to explicit domain in production
  - Add validation: log WARNING if `corsOrigin` contains `*` in production mode
  - Update `.env.example` with production CORS guidance comment

---

## Phase 10: Production Deployment (US7)

- [ ] T048 [US7] Create `infra/docker/docker-compose.prod.yml`:
  - `backend` service: image, env_file, healthcheck (`curl /health`), restart: unless-stopped, depends_on postgres + redis
  - `frontend` service: image, restart: unless-stopped, depends_on backend
  - `postgres` service: `pgvector/pgvector:pg17`, volume, healthcheck
  - `redis` service: `redis:7-alpine`, volume, healthcheck
  - No dev volumes or hot-reload mounts
  - Named volumes: `postgres_data`, `redis_data`

- [ ] T049 [US7] Create `apps/backend/.env.production.example`:
  - All required env vars with `CHANGE_ME` placeholder values
  - Comments explaining each variable
  - Never contains real credentials

- [ ] T050 [US7] Create `docs/deployment/PRODUCTION_RUNBOOK.md`:
  - Section 1: Prerequisites (Docker, Node.js, Postgres, Redis)
  - Section 2: Environment setup (copy .env.production.example → .env.production)
  - Section 3: First deployment (generate Prisma client, run migrate deploy, start containers)
  - Section 4: Subsequent deployments (pull image, run migrate deploy, restart)
  - Section 5: Database backup (`pg_dump`) and restore (`pg_restore`) procedures
  - Section 6: TLS/Nginx reverse proxy configuration
  - Section 7: Health monitoring (health endpoint, readiness probe)
  - Section 8: Rollback procedure (restore backup, roll back migration)
  - Section 9: Container resource limits guidance

- [ ] T051 [US7] Verify existing Dockerfiles in `apps/backend/docker/` and `infra/docker/`:
  - Confirm multi-stage build for backend (build → production)
  - Confirm frontend Dockerfile exists and produces optimized Next.js output
  - Document any issues found

---

## Phase 11: Documentation Corrections (US8)

- [ ] T052 [US8] Update `CURRENT_STATUS.md`:
  - Correct model count: `43 models` → `52 models`
  - Update date: `2026-08-19` → `2026-10-26`
  - Backend progress: change from `0%` to reflect actual implemented state
  - Frontend progress: Phase 14 "➡️ Next" → "🟡 In Progress (Admin, Chat, Analytics implemented)"
  - Add Phase 15 in progress state
  - Admin module: update from "✅ Scaffolded" to "✅ Implemented" after T011 complete

- [ ] T053 [US8] Update `apps/frontend/README.md`:
  - Remove Create Next App boilerplate content
  - Add: project overview, stack (Next.js 16, React 19, Tailwind CSS v4, Zustand, TanStack Query)
  - Add: local development setup (env vars, npm run dev)
  - Add: test commands (npm run test, npm run test:e2e)
  - Add: link to backend README and root README

- [ ] T054 [US8] Update `ROADMAP.md`:
  - Align Phase 14 description with what is actually implemented in frontend
  - Add Phase 15: "Production Readiness" with status
  - Remove inconsistencies with CURRENT_STATUS.md

- [ ] T055 [US8] Update `CHANGELOG.md`:
  - Add entry for Phase 14 (Frontend Implementation) with implemented features
  - Add entry for Phase 15 (Admin, Testing, Production Readiness)
  - Follow existing changelog format

---

## Phase 12: Final Verification

- [ ] T056 [P] Run backend lint: `cd apps/backend && npm run lint`
- [ ] T057 [P] Run frontend lint: `cd apps/frontend && npm run lint`
- [ ] T058 [P] Run backend typecheck: `cd apps/backend && npm run typecheck`
- [ ] T059 [P] Run frontend typecheck: `cd apps/frontend && npm run typecheck`
- [ ] T060 Run backend unit tests: `cd apps/backend && npm run test`
- [ ] T061 Run frontend Vitest tests: `cd apps/frontend && npm run test`
- [ ] T062 Run Prisma validation: `cd apps/backend && npx prisma validate && npx prisma format`
- [ ] T063 Run backend build: `cd apps/backend && npm run build`
- [ ] T064 Run frontend build: `cd apps/frontend && npm run build`

---

## Dependencies

```
T004–T009 (DTOs) → T010 (AdminService) → T011 (AdminController) → T012 (Module) → T013 (AppModule)
T013 → T014 (Frontend service update)
T014 → T015, T016 (Frontend page updates)
T018–T021 (Vitest setup) → T022–T031 (Component tests)
T032–T035 (Unit tests) → T036–T038 (E2E tests)
T021 (package.json update) → T039 (CI fix)
T010–T013 (Admin API) → T036 (Admin E2E)
All implementation → T056–T064 (Verification)
```

## Parallel Execution Opportunities

- T004–T009 can run in parallel (different DTO files)
- T022–T031 can run in parallel (different test files)
- T039–T042 can run in parallel (different workflow files)
- T043–T047 can run in parallel (different security checks)
- T056–T059 can run in parallel (lint/typecheck for both apps)

## Implementation Strategy

**MVP Scope** (minimum to unblock production):

- US1 (Admin API) — unblocks frontend and monitoring
- US6 (Security fixes) — required for production
- US7 (Deployment runbook) — required for production
- US8 (Documentation) — correctness

**Full Scope** adds:

- US2 (Frontend admin connectivity)
- US3 (Frontend tests)
- US4 (Backend tests)
- US5 (CI fixes)
