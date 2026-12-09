# Day 1 — Platform Foundation, Auth/Session Core & 8 `@/core` Architectures

> **Date:** 2026-12-09 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Scope:** `(other)/auth/*`, `settings`, `profile`, `notifications`, `src/core/*`, `src/utils/secureTokenManager.js`, `src/utils/httpClient.js`, `src/app/api/*`, `NexoraAI`, `Guidance`, `searchIndex`  
> **Backend Scope:** `TCL-HRM-API` (`authentication`, `microservice_auth`, `sync_provider`, `notification`) & `TCL-NEXORA-ERP-API` (`authentication`, `hrm_bridge`, `sync_consumer`)

---

## 1. Day 1 Plan & Objectives

1. **Understand the full-stack foundation:** How Next.js 14 (`TCL-HRM-SITE`), Django HRM (`:8000`), Django ERP (`:4000`), and Nexora AI (`:8100`) authenticate, sync state, stream notifications, preview PDFs, and enforce architectural rules.
2. **Master all 8 `@/core` architectures (A–H)** so every module in Days 2–20 can be understood in minutes.
3. **Audit & fix Day 1 platform code** using Red-Green-Refactor TDD.
4. **Run verification gates:** Vitest unit/contract tests + `tsc --noEmit` + targeted ESLint + **CodeRabbit CLI Review** + **Playwright E2E (`tests/security.spec.js`)**.

---

## 2. Combined Backend + Frontend System Architecture

### 2.1 End-to-End Authentication, Token Lifecycle & Cross-Service Trust

| Layer | Backend Implementation | Frontend Implementation | How They Fit Together |
|---|---|---|---|
| **Login & Refresh Cookie** | `TCL-HRM-API/authentication/views.py` (`LoginView`, `CookieTokenRefreshView`, `LogoutView`) issues short-lived JWT access token (`sid`, `super_user` claims) + **`hrm_refresh` HttpOnly cookie**. | `src/app/(other)/auth/sign-in/components/useSignIn.js` + `src/utils/secureTokenManager.js` stores access token in memory + tab `sessionStorage` (`sec_access_token`); refresh token is NEVER readable by JS. | `BaseURL.jsx` rewrites private/loopback IPs (`followPageHost`) so `SameSite=Lax` cookies stay same-site on both `localhost` and LAN IPs. Removing `localStorage.auth_session` syncs logout across all open tabs. |
| **ERP Request Auth** | `TCL-NEXORA-ERP-API/authentication/drf_auth.py` (`HRMJWTAuthentication`) + `middleware.py` calls `HRMAuthClient.validate_token(token)` → `TCL-HRM-API` `/api/auth/service/validate-token/` (HMAC-signed via `service_signing.py`, cached locally) and builds an ephemeral `ERPUser(user_data)` bound to `sid`. | `src/utils/httpClient.js` exports `http` (`BaseURL :8000`) and `erpHttp` (`ERP_BASE_URL :4000`), both using `authenticatedFetch`. | Single login across HRM, ERP, and Nexora AI! No duplicated password table in ERP; server-side session revocation propagates via `sync_provider/session_events.py` → `sync_consumer`. |
| **Cross-Service Data Sync** | `TCL-HRM-API/sync_provider/` pushes/exposes Company, Employee, Signatory, Payroll & Session events; `TCL-NEXORA-ERP-API/sync_consumer/` + `hrm_bridge/` ingests them. `microservice_auth/` retains dynamic service registry & health check (`client.py`). | `src/config/featuresRegistry.js` separates `HRM_FEATURES` (`isHrm: true` → `/api/signatory/`) from `ERP_FEATURES` (`isHrm: false` → `/api/system-manager/`). | Frontend never hardcodes service URLs or domain routing flags inside page components. |
| **Real-Time Notifications** | `TCL-HRM-API/authentication/urls.py` (`WebSocketTicketView` at `/api/auth/ws-ticket/`) issues short-lived WS tickets; `TCL-HRM-API/notification/consumers.py` streams notifications via Django Channels WebSocket + Web Push (FCM). | `AppNotificationContext.jsx` + `src/app/(admin)/notifications/page.jsx` + `WebPushPrompt.jsx`. | Avoids leaking long-lived JWTs in WebSocket query strings; browser registers FCM token piggybacking on `refreshSession(extraBody)`. |
| **Password Change & Reset** | `TCL-HRM-API/authentication/views.py:1043` (`change_password`) expects `{ current_password, new_password, confirm_new_password }` and returns `{ message }` or `{ error }`. Password reset uses identifier-only flow (never reveals whether an account exists). | `src/app/(other)/auth/_shared/authApi.js` posts without silent-refresh interception so `401` domain errors (`Invalid credentials`, `Email not verified`) surface cleanly; forced-change logins redirect to `/auth/change-password?required=1`. | Note: `PasswordChangeSerializer` in `serializers.py` defines `new_password_confirm` (unused), while the view reads `confirm_new_password` directly. |
| **PDF Preview Proxy** | Both `TCL-HRM-API/report_engine/` and `TCL-NEXORA-ERP-API/report_engine/` serve binary PDFs requiring `Authorization: Bearer`. | `POST /api/pdf-preview` validates route against `ALLOWED_PATH_PREFIXES` / `HRM_PATH_PATTERNS` / `ERP_PATH_PATTERNS` (`pdfPreviewUtils.js`), stores ticket payload in a path-scoped `HttpOnly; SameSite=Strict; Max-Age=300` cookie, and `303`-redirects to `GET /api/pdf-preview/[ticket]/[filename]`. | Allows native browser PDF viewer tabs with proper filenames without ever putting JWTs in URLs. |
| **Global Providers & Helpers** | `manage.py sync_menu_features` diffs HRM's `Feature` table against `menu-features.json` / `GET /api/menu-initialize`. | `AppProvidersWrapper.jsx` wraps `QueryClientProvider` (1m stale, 5m gc, no window-focus refetch), global non-GET 2xx toast interceptor, wheel-blur on number inputs, `NexoraAIProvider` (`:8100` SSE-over-POST), and `GuidanceProvider` (`Shift+?`, 250+ page guides). | `toast.js` strips Django ORM `Choices are:` dumps & tracebacks, suppresses auth-expiry spam, and lets component toasts cancel generic interceptor toasts within 150ms. |

### 2.2 The 8 `@/core` Frontend Architectures (Quick Field Guide for Days 2–20)
- **Arch A (`CrudListPage` + `CrudDetailsPage`):** Full workflow/lifecycle with `[id]/page.jsx`, signatory approvals, audit history, and child tabs (`CrudSubTable` with namespaced `?emp_page=` URL params).
- **Arch B (`CrudListPage isNavigation=false` + `CrudFormModal` + `CrudDetailModal`):** Zero `[id]` route; 3 configs (`module`, `form`, `detail`) drive everything.
- **Arch C (`ReportHubPage` + `ReportExplorerFrame`):** Auto-selects `BaseURL` vs `ERP_BASE_URL` via `config.isHrm`.
- **Arch D (`RHFLineItemsGrid` + `DocumentTotalsCard` + `AccountingTraceCard` + `erpMoney`):** Multi-line documents supporting `editable` and `pick` modes (PO→GRN, GRN→Bill) with **BigInt fixed-point arithmetic (`10^4` scale, half-away-from-zero rounding)**.
- **Arch E (`CrudWorkspaceHub` + `useWorkspaceScope`):** Multi-feature RBAC (`useBulkPagePermissions`) + 1/2-level `?tab=&sub_tab=` URL sync without React tab remounts.
- **Arch F (`CrudConfigPage`):** Declarative View/Edit company-singleton settings (`-1` sentinel handling).
- **Arch G (`CrudTreeListPage` + `useLazyTree`):** Reuses `CrudListPage` chrome while swapping body for `CrudTreeTable` or `CrudGroupedTable`.
- **Arch H (`CrudWorkbenchPage`):** Fail-closed RBAC + company scope + KPI strip around custom visual canvases.

---

## 3. Code Review Findings & Fixes Applied (TDD)

| ID | Severity | File(s) | Root Cause Found | Fix Applied | Reproduction Test |
|---|---|---|---|---|---|
| **D1-01** | **P1** | `src/app/(other)/auth/change-password/components/ChangePassword.jsx` | (1) "Forgot current password?" showed a fake toast claiming reset instructions were emailed without calling any API; (2) Forced-change mode (`?required=1`) still showed links to `/dashboards/analytics`; (3) Backend errors keyed on `confirm_new_password` were dropped because RHF field is `new_password_confirm`. | Added `ActionConfirmModal` to cleanly revoke/clear session and redirect to `/auth/reset-password`; hid dashboard links in forced-change mode (replaced with "Sign Out"); added `confirm_new_password -> new_password_confirm` field error alias. | `src/__tests__/day01PlatformFixes.test.jsx` (RED → GREEN) |
| **D1-02** | **P1** | `src/utils/secureTokenManager.js` | `authenticatedFetch` called patched `window.fetch` without opt-out, causing a **3× token refresh cascade** when a protected endpoint persistently returned `401` (`window.fetch` retried → `authenticatedFetch` retried → `window.fetch` retried again). | Added `_skipInterceptorRetry: true` flag from `authenticatedFetch` (stripped cleanly in `window.fetch` before forwarding to `originalFetch`), preserving `AppProvidersWrapper` toasts while guaranteeing **at most 1 refresh + 1 retry**. | `src/__tests__/secureTokenManager.test.js` (RED → GREEN: 3 refreshes → 1) |
| **D1-03** | **P2** | `src/hooks/useProfileDetails.js` & `src/components/views/MyProfilePage.jsx` | (1) `updateProfilePicture` / `updateProfile` called `fetchProfile()` AND dispatched `'profile-updated'`, causing the originating hook instance to refetch twice; (2) `URL.createObjectURL` never revoked; (3) Hardcoded `bg-white` broke Dark Mode; (4) `employee_status \|\| 'Active'` violated Zero Arbitrary Fallbacks. | Tracked synchronous `activeDispatchSource` so sibling instances (`ProfileDropdown`, `BrandingContext`) still sync while originator fetches once; revoked blob URLs on change/unmount; removed hardcoded `bg-white` and light hex colors; removed fabricated `'Active'` fallback. | `src/__tests__/day01PlatformFixes.test.jsx` (RED → GREEN) |
| **D1-04** | **P2** | `src/app/(admin)/notifications/page.jsx` | `hasUnread` checked only current page's 20 rows instead of `totalUnreadCount > 0`; `handleDownloadLink` passed `fullUrl` to `authenticatedFetch` without verifying `isTrustedApiUrl`. | Updated `hasUnread = totalUnreadCount > 0 \|\| notifications.some((n) => !n.read)` and guarded `handleDownloadLink` with `isTrustedApiUrl(fullUrl)`. | `src/__tests__/day01PlatformFixes.test.jsx` (RED → GREEN) |
| **D1-05** | **P2** | `src/app/api/pdf-preview/route.js` | Ticket cookie `pdf_preview_<ticket>` had no explicit `Max-Age` TTL. (Note: double upstream fetch in `POST` + `GET` remains an architectural backlog optimization for `report_engine`.) | Added `Max-Age=300` (5-minute TTL) to `Set-Cookie`. | `src/__tests__/day01PlatformFixes.test.jsx` (RED → GREEN) |
| **D1-06** | **P2 (Deferred)** | `src/utils/nexoraAiApi.js` | Requests to Nexora AI (`:8100`) sit outside `isTrustedApiUrl`, so a server-revoked `401` fails immediately without one refresh+retry. | Tracked for Day 20 / AI hardening pass. | — |

---

## 4. Verification Gate Results

### 4.1 Automated Unit, Guard, Type & Lint Checks
- **Baseline Full Vitest (`npm test`):** ✅ 274/274 files, 5,460/5,460 passed (pre-fix).
- **Day 1 Targeted Vitest (post-fix + post-CodeRabbit):** ✅ 5/5 files, 204/204 passed (`secureTokenManager.test.js` 26, `day01PlatformFixes.test.jsx` 8, `sessionCache.test.js` 2, `erpArchitectureGuard.test.js` 162, `menuRegistryConsistency.test.js` 6).
- **TypeScript (`npx tsc --noEmit`):** ✅ 0 errors.
- **Targeted ESLint (all 8 Day 1 modified/added code files):** ✅ 0 warnings, 0 errors.

### 4.2 CodeRabbit CLI Review
- **Command:** `coderabbit review --agent --uncommitted --include-untracked`
- **Scope:** All 10 Day 1 files (`secureTokenManager.js`, `useProfileDetails.js`, `MyProfilePage.jsx`, `ChangePassword.jsx`, `notifications/page.jsx`, `api/pdf-preview/route.js`, `secureTokenManager.test.js`, `day01PlatformFixes.test.jsx`, `20-DAY-PLAN.md`, `day-01-platform-core.md`).
- **Outcome:** `review_completed` — **0 critical · 0 major · 1 minor**.
- **Actionable Finding Fixed:**
  - `minor` (`src/hooks/useProfileDetails.js:33` — *"Preserve recovery when the originating refresh fails"*): Updated `fetchProfile()` to return a boolean success indicator and pass `{ skipSelf: refreshed }` to `broadcastProfileUpdated()` so the originating hook still retries via its event listener if the initial post-mutation GET fails. Added a dedicated unit test in `src/__tests__/day01PlatformFixes.test.jsx` verifying recovery.

### 4.3 Playwright E2E Testing (`tests/security.spec.js`, `Desktop-1920x1080`)
- **Passed (4/4 runnable without credentials):**
  - ✅ `security headers › pages carry the security headers` (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `CSP`, no `X-Powered-By`)
  - ✅ `security headers › the removed NextAuth route is gone` (`/api/auth/session` returns 404)
  - ✅ `signed-in session › a 403 from the permission API signs the user out at once`
  - ✅ `signed-in session › service endpoints refuse unsigned calls` (verified live against HRM backend: all 6 unsigned calls returned 401/403)
- **Skipped (2) / Blocked on Expired Auth State (6):**
  - `tests/auth.setup.js` skipped because `E2E_USERNAME` and `E2E_PASSWORD` were not set in the environment, leaving the stale `.auth/user.json` from Dec 3, 2026 (expired `hrm_refresh` cookie).
  - **To run all 12 signed-in security E2E tests:**
    ```powershell
    $env:E2E_USERNAME="<your_user>"
    $env:E2E_PASSWORD="<your_pass>"
    npx playwright test tests/security.spec.js --project=Desktop-1920x1080
    ```

---

## 5. Day 1 Sign-Off & Readiness for Day 2
- **Code & Architecture:** ✅ Reviewed (combined Backend + Frontend), 5 real defects fixed via TDD, CodeRabbit feedback resolved, 0 lint/type errors.
- **Remaining Action to Complete Signed-In E2E Gate:** Run `tests/security.spec.js` once with `E2E_USERNAME` / `E2E_PASSWORD` set to refresh `.auth/user.json`.
- **Next Day:** Generate `docs/20-day-system-mastery/day-02-permissions-signatory.md` from `20-DAY-PLAN.md` (`Permissions` + `ERP Signatory` across `TCL-HRM-API/manage_permissions`, `TCL-NEXORA-ERP-API/permission_manager` + `system_manager/signatory_layer`, and `TCL-HRM-SITE`).

