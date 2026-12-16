# Feature Specification: Admin, Testing, Documentation & Production Readiness

**Feature ID**: 004  
**Feature Name**: admin-testing-docs-production  
**Created**: 2026-10-26  
**Status**: In Progress  
**Classification**: LARGE  
**Impact Score**: 8

---

## Problem Statement

The AI Digital Twin Platform has a complete backend (26 modules, analytics, chat, RAG, search) and a substantial frontend (14 feature areas), but is missing four critical operational layers that prevent production release:

1. **Admin API**: The admin controller and service are empty shells. Platform administrators cannot view users, workspaces, system health, job status, or provider metrics through an authenticated admin API.
2. **Testing Coverage**: Frontend `test` script is a placeholder echo. Backend has minimal unit tests. E2E tests have a single smoke spec. CI runs the frontend placeholder without detecting the gap.
3. **Documentation Accuracy**: CURRENT_STATUS.md reports 43 Prisma models (actual: 52+), Phase 14 listed as "Next" when the frontend is substantially implemented, and the frontend README retains Create Next App boilerplate.
4. **Production Deployment**: No deployment runbook, migration procedure, TLS/domain guidance, or health check configuration exists for a controlled production release.

---

## User Stories

### US1 — Admin API (Backend)

**As a** platform administrator,  
**I want** authenticated, role-protected REST endpoints for platform oversight,  
**so that** I can monitor users, workspaces, system health, background jobs, and AI provider usage without direct database access.

**Acceptance Criteria**:

- GET `/api/v1/admin/overview` returns platform-wide stats (requires ADMIN role)
- GET `/api/v1/admin/users` returns paginated user list (reuses existing UsersService, requires ADMIN role)
- GET `/api/v1/admin/workspaces` returns paginated workspace list (requires ADMIN role)
- GET `/api/v1/admin/jobs` returns background job summary (requires ADMIN role)
- GET `/api/v1/admin/providers` returns AI provider metrics (requires ADMIN role)
- GET `/api/v1/admin/audit-logs` returns paginated audit log (requires ADMIN role)
- All endpoints reject non-admin users with 403
- No secrets, OAuth tokens, or password hashes are exposed
- Pagination and filtering applied to list endpoints

### US2 — Frontend Admin Connectivity

**As a** platform administrator using the admin UI,  
**I want** the admin dashboard to show real data from backend APIs,  
**so that** I can see actual platform health, job metrics, provider status, and user/workspace counts.

**Acceptance Criteria**:

- Admin overview page fetches from `/api/v1/admin/overview` (not workspace-scoped analytics)
- System health shows real data from `/health` and `/ready` endpoints
- Queues table shows real job metrics from admin jobs endpoint
- Providers grid shows real AI provider metrics
- Workspaces table shows all workspaces (admin view, not user-scoped)
- Frontend redirects non-admin users away from admin routes
- Empty states render correctly when no data is available

### US3 — Frontend Component Testing

**As a** developer,  
**I want** frontend unit/component tests using Vitest + Testing Library,  
**so that** critical UI components can be verified without running a browser or production APIs.

**Acceptance Criteria**:

- Vitest + @testing-library/react configured for Next.js App Router
- Tests cover: auth forms, workspace selector, dashboard loading/empty states, repository listing, search interactions, chat message rendering, markdown/citations, admin access restrictions
- `npm run test` in frontend runs Vitest and exits non-zero on failure
- Test results uploaded as CI artifact
- Mocks replace API calls; tests do not require a running backend

### US4 — Backend Test Expansion

**As a** developer,  
**I want** expanded NestJS unit and E2E tests,  
**so that** security-sensitive and data-critical paths are verified automatically.

**Acceptance Criteria**:

- Unit tests added for: identity service (auth, refresh, logout), workspaces service (isolation), webhook signature validation, admin controller authorization
- E2E tests added for: full auth flow, workspace isolation (two users), admin RBAC
- All existing tests continue to pass
- Coverage report uploaded as CI artifact

### US5 — CI Workflow Quality

**As a** CI/CD maintainer,  
**I want** workflows that accurately reflect test outcomes and do not produce false-positive success,  
**so that** broken code is caught before reaching main.

**Acceptance Criteria**:

- Frontend `test` step in CI runs Vitest, not an echo placeholder
- Backend E2E tests run with Postgres and Redis services
- E2E job no longer restricted to `refs/heads/main` push only — runs on PRs
- Migration validation step added (prisma migrate status)
- Coverage and test reports uploaded as artifacts
- No duplicate job execution between ci.yml and test.yml

### US6 — Security Audit & Fixes

**As a** security engineer,  
**I want** confirmed security issues found and fixed,  
**so that** the platform meets minimum production security standards.

**Acceptance Criteria**:

- JWT strategy verified: guards applied globally, public decorator working
- Refresh token rotation verified: old tokens invalidated after rotation
- OAuth state parameter validated before token exchange
- CORS configured with explicit origins (not wildcard in production)
- Rate limiting verified on auth endpoints
- Webhook HMAC signature enforced (no bypass path)
- Admin endpoints verified: backend role check is the enforcer (not frontend only)
- Sensitive fields (passwordHash, tokens) excluded from all API responses
- No secrets logged at any log level

### US7 — Production Deployment Plan

**As a** DevOps engineer,  
**I want** a concrete, tested deployment runbook,  
**so that** the platform can be reliably deployed to production without data loss or downtime.

**Acceptance Criteria**:

- Production environment variable reference documented (.env.production.example)
- Database migration procedure documented and tested (prisma migrate deploy)
- Database backup/restore procedure documented
- Docker Compose production configuration created
- Health check endpoints configured in Docker for startup/liveness
- TLS/domain configuration documented
- Rollback procedure documented
- Structured logging confirmed for production
- Resource limits documented for containers

### US8 — Documentation Reconciliation

**As a** contributor or new team member,  
**I want** accurate project documentation,  
**so that** I have a correct understanding of the platform's actual state.

**Acceptance Criteria**:

- CURRENT_STATUS.md updated: model count corrected (43 → actual count), phase status reflects actual frontend implementation, backend progress reflects implemented state
- Frontend README.md: Create Next App boilerplate replaced with actual project documentation
- ROADMAP.md consistent with CURRENT_STATUS.md phase descriptions
- CHANGELOG.md updated with Phase 14 (frontend) and Phase 15 (production readiness) work
- PROJECT_REPORT.md reflects accurate architecture summary

---

## Scope

### In Scope

- Admin controller/service implementation (extending existing modules)
- Frontend admin service extension for new admin endpoints
- Vitest setup and component tests for frontend
- Backend unit and E2E test additions
- CI workflow fixes (no new workflows, fix existing)
- Verified security findings and targeted fixes
- Docker Compose production file and deployment runbook
- Documentation updates (no new documents where existing ones can be updated)

### Out of Scope

- New AI/RAG architecture changes
- New Prisma schema models
- Kubernetes deployment
- Multi-region deployment
- Performance load testing infrastructure
- New frontend features beyond connecting admin UI to APIs

---

## Dependencies

- Existing `AnalyticsService` (provides workspace-scoped job and AI metrics)
- Existing `UsersService` (provides paginated user list)
- Existing `WorkspacesService` (provides workspace list)
- Existing `HealthService` (provides readiness data)
- Existing `RolesGuard` and `@Roles` decorator (enforces ADMIN role)
- Existing `AuditLog` Prisma model (for audit log endpoint)
- Existing `BackgroundJob` Prisma model (for admin jobs view)

---

## Assumptions

1. No new Prisma migrations are required (admin endpoints use existing models)
2. Vitest is preferred over Jest for frontend tests (better Next.js App Router compatibility)
3. The admin module imports from AnalyticsModule, UsersModule, WorkspacesModule (imports declared in AdminModule)
4. Production deployment is Docker Compose based (not Kubernetes)
5. The `.env.production.example` file does not contain real credentials
6. E2E tests use test fixtures rather than real GitHub credentials

---

## Success Criteria

1. All admin endpoints return 403 for non-admin users
2. Frontend Vitest tests pass with `npm run test` returning exit code 0
3. Backend test coverage increases measurably (not just scaffolded)
4. CI completes without false-positive success on placeholder scripts
5. No confirmed security vulnerabilities remain unaddressed
6. Deployment runbook allows a fresh production deployment from documentation alone
7. CURRENT_STATUS.md model count matches `prisma schema` actual count
8. All verification checks (lint, typecheck, test, build) pass in CI
