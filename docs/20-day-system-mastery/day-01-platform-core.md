# Day 1 — Platform Core, Auth/Session Security, Shell Services & 8 `@/core` Architectures

> **Date:** 2026-12-09 · **Master Plan:** [20-DAY-PLAN.md](./20-DAY-PLAN.md)  
> **Frontend Repo (`TCL-HRM-SITE`):** `(other)/auth/*`, `settings`, `profile`, `notifications`, `src/core/*`, `src/utils/secureTokenManager.js`, `src/utils/httpClient.js`, `src/app/api/*`, `NexoraAI`, `Guidance`, `searchIndex`  
> **HRM Backend (`TCL-HRM-API` :8000):** `authentication/`, `microservice_auth/`, `sync_provider/`, `notification/`  
> **ERP Backend (`TCL-NEXORA-ERP-API` :4000):** `authentication/`, `hrm_bridge/`, `sync_consumer/`  
> **AI Microservice (:8100):** Nexora AI (shares HRM JWT)

---

## 1. Big Picture: Why Day 1 Exists & How It Builds the Whole System

Every single business module you will test in **Days 2–20** (Employees, Payroll, Accounting, Procurement, Inventory, Sales, Production, Projects, Planning & Forecasting, Assets, Dashboards) stands on top of **Day 1's Platform Core**.

If you understand Day 1 deeply, you will understand:
- **How a user logs in once** and seamlessly accesses **3 separate backend services** (HRM `:8000`, ERP `:4000`, Nexora AI `:8100`) without logging in 3 times.
- **How security works end-to-end** (XSS-proof HttpOnly refresh cookies, 2-tier session revocation via `sid` and `auth_version`, multi-tab rotation grace windows, CSP headers, and token-leak guards).
- **How real-time updates work** (WebSocket notifications AND live permission invalidation across open tabs without reloading).
- **How every single page in the portal is built** using the **8 `@/core` Frontend Architectures (A–H)** so you never get lost inside 380+ pages.

### How Day 1 Connects to the Rest of the System (In Two Simple Views)

#### View 1: The Login Story — How 1 Login Unlocks All 3 Backends

```text
  [ 1. HR Creates Employee Record ]     (Day 4: Employees)
                  │
                  ▼
  [ 2. Employee Signs Up & Logs In ]    (Day 1: /auth/sign-up -> /auth/sign-in)
                  │
                  ▼
  [ 3. HRM Backend (:8000) Issues ONE Login ]
       • Short-lived JWT Access Token   (stored in browser tab memory)
       • Long-lived HttpOnly Cookie     (hrm_refresh — hidden from JavaScript)
                  │
     ┌────────────┼────────────┬───────────────────────────┐
     ▼                         ▼                           ▼
┌─────────────────────┐  ┌──────────────────────────┐  ┌─────────────────────┐
│ HRM Backend (:8000) │  │   ERP Backend (:4000)    │  │  Nexora AI (:8100)  │
│ Employees, Payroll, │  │ Accounting, Procurement, │  │  AI Chat Assistant  │
│ Attendance, Leave,  │  │ Sales, Inventory, Assets,│  │  (accepts the same  │
│ Permissions         │  │ Projects & Construction  │  │   HRM JWT token)    │
└─────────────────────┘  │ (asks HRM to verify JWT) │  └─────────────────────┘
                         └──────────────────────────┘
```

**Why this matters:** A user never logs into ERP or Nexora AI separately. **HRM (`:8000`) is the single Identity Provider.** Whenever the user opens an ERP screen (like Accounting or Inventory), the browser sends that exact same HRM token to ERP (`:4000`), and ERP checks with HRM to confirm the token is still valid (caching the answer so it stays fast).

#### View 2: The 5 Shared Platform Services Around Every Page (Days 2–20)

Once you are logged in and open **any** business page (e.g., Purchase Order, Payroll Run, or Chart of Accounts), Day 1 runs **5 invisible helper services** around that page:

```text
                        ┌────────────────────────────────────┐
                        │        ANY BUSINESS PAGE           │
                        │  (Days 2–20: Payroll, Accounting,  │
                        │   Procurement, Inventory, Sales,   │
                        │   Production, Projects, Assets)    │
                        └─────────────────┬──────────────────┘
                                          │
      ┌───────────────┬───────────────────┼───────────────────┬────────────────┐
      ▼               ▼                   ▼                   ▼                ▼
┌───────────┐   ┌───────────┐       ┌───────────┐       ┌───────────┐    ┌───────────┐
│ 1. Live   │   │ 2. PDF    │       │ 3. Search │       │ 4. Guide  │    │ 5. AI     │
│ WebSocket │   │ Proxy     │       │ Palette   │       │ (Shift+?) │    │ Assistant │
├───────────┤   ├───────────┤       ├───────────┤       ├───────────┤    ├───────────┤
│• Bell     │   │• Powers   │       │• Topbar   │       │• Opens    │    │• Side     │
│  alerts   │   │  Print /  │       │  keyword  │       │  business │    │  panel    │
│• Live     │   │  PDF btns │       │  search   │       │  rules,   │    │  stays    │
│  RBAC     │   │• Safe     │       │• Jumps to │       │  tooltips │    │  open     │
│  refresh  │   │  HttpOnly │       │  allowed  │       │  & tours  │    │  across   │
│  (no F5!) │   │  ticket   │       │  pages    │       │  for page │    │  pages    │
└───────────┘   └───────────┘       └───────────┘       └───────────┘    └───────────┘
```

---

## 2. Deep Dive: Every Part, What It Does, Relations & All Edge Cases

---

### Part 1 — Authentication Suite (`/auth/*`)

**Business Problem Solved:** Controls who can enter the enterprise portal, ensures only real HR-registered employees can create accounts, enforces forced password changes on HR-created default passwords, prevents account enumeration / brute-force attacks, and maintains an immutable audit log of every login event.

#### Files to Know
- **Backend (`TCL-HRM-API/authentication/`):**
  - `models.py`:
    - `HRMUser` (`UUID` PK, `username`, `email`, `employee_profile` **1-to-1 FK to `EmployeeBasicInformation`**, `is_admin`, `is_blocked`, `is_verified`, `is_active`, `auth_version`, `must_change_password`).
    - `VerificationCode` (6-digit `code`, `purpose`: `'verify'` or `'reset'`, `attempts` burnt at `5`, `expires_at` = 60 min, `is_used`).
    - `AuthenticationLog` (immutable audit trail: `LOGIN`, `LOGOUT`, `SIGNUP`, `PASSWORD_RESET`, `VERIFICATION`, `TOKEN_REFRESH`, `LOGIN_FAILED`, `PASSWORD_CHANGE`, `LOGIN_THROTTLED` with IP + user-agent).
  - `urls.py` & `views.py`:
    - `POST /api/auth/signup/`
    - `POST /api/auth/verify-email/` & `POST /api/auth/resend-verification/`
    - `POST /api/auth/login/`
    - `POST /api/auth/logout/`
    - `POST /api/auth/token/refresh/` (`CookieTokenRefreshView`)
    - `POST /api/auth/password-reset/request/` & `POST /api/auth/password-reset/confirm/`
    - `POST /api/auth/change-password/`
    - `GET /api/auth/get-user-details/` & `POST /api/auth/update-profile/`
    - `POST /api/auth/ws-ticket/`
    - `POST /api/auth/service/validate-token/` (HMAC-signed, called by ERP!)
  - `session_security.py`:
    - `issue_tokens(user, sid)` embeds `sid`, `auth_version`, and signed `super_user` claim.
    - `issue_password_change_token(user)` issues a **10-minute access token** with `scope: 'password_change'` and **NO refresh token** (can ONLY hit `change-password/`!).
    - `remember_rotation` + `rotation_successor` (60-second Redis grace window, up to 3 hops) prevents multi-tab simultaneous refresh races from logging users out.
    - `revoke_session(sid)` denies a single login; bumping `HRMUser.auth_version` retires **every login on every device** at once.
- **Frontend (`TCL-HRM-SITE/src/app/(other)/auth/`):**
  - `_shared/authApi.js`: Deliberately calls `fetch` directly (NOT `authenticatedFetch`) so `401` responses return structured domain reasons (`Email not verified`, `Invalid credentials`) instead of triggering silent refresh loops.
  - `sign-in/components/useSignIn.js` & `SignIn.jsx`
  - `sign-up/components/SignUp.jsx`
  - `verify-email/components/EmailVerification.jsx`
  - `reset-password/components/PasswordResetRequest.jsx`
  - `reset-password-confirm/components/PasswordResetConfirm.jsx`
  - `change-password/components/ChangePassword.jsx`

#### Relations to Other Modules
- **Upstream → Day 4 (`Employees`):** `SignupSerializer` searches `EmployeeBasicInformation` (by `employee_id`) or `EmployeeContactInformation` (by `employee_office_email` first, then `employee_personal_email`). **Nobody can sign up unless HR already created their employee record.**
- **Downstream → Day 2 (`Permissions`), All HRM & ERP Modules:** Login issues the JWT carrying `sid`, `auth_version`, and `super_user` that unlocks `MenuPermissionContext`, `ModuleGuard`, and ERP's `HRMJWTAuthentication`.
- **Downstream → Day 1 Notifications (`FCMDevice`):** Logout revokes the `sid`, which also switches off `FCMDevice` web/mobile push tokens registered under that `sid`.

#### All Cases & Scenarios in Authentication

| # | Case / Scenario | What Happens (Backend + Frontend) |
|---|---|---|
| 1 | **Normal Sign-In (Employee ID, Username, or Email)** | `POST /api/auth/login/` with `credentials: 'include'` sets HttpOnly `hrm_refresh` cookie + returns `{ access, user }`. Frontend runs `clearAllUserCaches()`, stores access token in memory + `sessionStorage.sec_access_token`, sets `localStorage.auth_session = '1'`, and hard-navigates (`window.location.href`) to `safeRedirectPath(redirectTo)` so TanStack Query starts completely fresh. |
| 2 | **Wrong Password or Unknown Account (401 / 404)** | Returns `Invalid credentials` without revealing whether password or identifier was wrong (anti-enumeration). Logged in `AuthenticationLog` as `LOGIN_FAILED`. |
| 3 | **Brute-Force Rate Limit (429)** | Fixed-window cache counter trips (`LOGIN_THROTTLED` in `AuthenticationLog`); frontend shows warning toast to wait. (Fails open if Redis cache is down so logins aren't bricked.) |
| 4 | **Unverified Email Login (401 `Email not verified`)** | Backend sends a fresh 6-digit code and returns `{ error: 'Email not verified', user_id }`. Frontend saves `localStorage.pending_user_id` and redirects to `/auth/verify-email`. |
| 5 | **Blocked or Inactive Account** | `HRMUser.is_blocked=True` or `is_active=False` refuses login and bumps `auth_version`, kicking out any active sessions everywhere. |
| 6 | **Default Password — Forced Password Change** | When `HRMUser.must_change_password=True`, login returns `{ password_change_required: true, access: <10m password_change scoped token> }` with **no refresh cookie**. Frontend saves intended destination in `sessionStorage.post_password_change_redirect` and sends user to `/auth/change-password?required=1` (dashboard links hidden; only Change Password or Sign Out allowed). Submitting a new password clears `must_change_password`, issues a full token, and redirects to the intended page. |
| 7 | **Sign-Up Edge Cases** | (a) Unknown Employee ID/email → `400`; (b) Shared personal email across 2 employees → `400` telling user to use Employee ID or office email; (c) Account already linked to `employee_profile` → `400`; (d) Valid → creates unverified `HRMUser`, stores `pending_user_id`, sends 6-digit code, routes to `/auth/verify-email`. |
| 8 | **Email Verification Edge Cases** | (a) Visiting `/auth/verify-email` with no `pending_user_id` redirects to `/auth/sign-up`; (b) Code must be 6 digits (`^\d{6}$`); (c) Code expires in 60 min; (d) After `5` wrong attempts (`MAX_CODE_ATTEMPTS`), code is burnt and user must click Resend. |
| 9 | **Password Reset (Identifier-Only Anti-Enumeration)** | `/auth/reset-password` redirects already-authenticated users to `/dashboards/analytics`. Submitting an identifier stores `sessionStorage.reset_identifier` (backend never reveals if account exists), sends 6-digit `purpose='reset'` code, routes to `/auth/reset-password-confirm`. Confirming resets password + bumps `auth_version` (logs out all devices!). |
| 10 | **Change Password — "Forgot current password?"** | Clicking "Forgot current password?" opens an `ActionConfirmModal` explaining the user will be signed out and redirected to `/auth/reset-password` (revokes server session + clears local caches first so `/auth/reset-password` doesn't bounce them back to the dashboard!). |
| 11 | **Open-Redirect / XSS `redirectTo` Attack** | Visiting `/auth/sign-in?redirectTo=javascript:alert(1)` or `//evil.com`: `safeRedirectPath()` rejects non-relative / protocol-relative / JS URLs and falls back to `/dashboards/analytics`. |

---

### Part 2 — Session Security, Dual-Backend HTTP Core & Global Providers

**Business Problem Solved:** Keeps users continuously signed in across long ERP workdays without exposing long-lived secrets to XSS, survives brief backend restarts without kicking users out, prevents stale cache leakage across user switches, and routes every API call to the right microservice (`HRM` vs `ERP`) automatically.

#### Files to Know
- **Frontend:**
  - `src/components/utils/BaseURL.jsx`: Resolves `BaseURL` (HRM `:8000`), `ERP_BASE_URL` (ERP `:4000`), and `getNexoraAiBaseUrl()` (`:8100`). `followPageHost()` rewrites private/loopback hosts so `SameSite=Lax` cookies match whether opened via `localhost` or `192.168.x.x`.
  - `src/utils/secureTokenManager.js`: Token storage, JWT decode, server clock-skew learning (`auth_clock_skew_ms`), deduplicated `refreshSession()`, exponential backoff (`[15s, 30s, 60s, 120s]`), multi-tab logout `storage` listener, `isTrustedApiUrl()`, `authenticatedFetch()` (with `_skipInterceptorRetry: true`), and global `window.fetch` Bearer-attachment + single-retry interceptor.
  - `src/utils/httpClient.js`: Exports `http` (`createHttpClient(BaseURL)`) and `erpHttp` (`createHttpClient(ERP_BASE_URL)`), `normalizeParams` (`companyId` → `company_id`, `pageSize` → `page_size`, strips empty strings), `serializeParams`, and `.blob()` for file downloads.
  - `src/utils/api.js`: `handleApiError` (throws JSON string on `400` so forms bind field errors via `applyServerErrors`; extracts human message on other errors; returns `null` on `204`).
  - `src/utils/sessionCache.js`: Single registry (`clearAllUserCaches` + `registerCacheClearer`) that wipes all user localStorage/sessionStorage keys and in-memory caches on sign-in, logout, or expiry.
  - `src/components/guards/SessionChecker.jsx`: Mounted in RootLayout — refreshes proactively when token is `< 30s` from expiry (polled every 2 min + on tab visibility, window focus, and route change) and logs out after **24 hours of inactivity**.
  - `src/components/wrappers/AuthProtectionWrapper.jsx`: Wraps `src/app/(admin)/layout.jsx` — runs `ensureValidSession()` before rendering any admin screen; redirects to `/auth/sign-in?redirectTo=<fullPath>`.
  - `src/components/wrappers/AppProvidersWrapper.jsx` & `src/utils/toast.js`: Provider tree (`QueryClientProvider` → `BrandingProvider` → `LayoutProvider` → `NotificationProvider` → `AppNotificationProvider` → `MenuPermissionProvider` → `NavigationHistoryProvider` → `PageTransitionProvider`), global non-GET `2xx` success-toast interceptor, search-placeholder normalizer, and number-input mouse-wheel blur guard.
  - `src/lib/reactQuery.js`: Singleton browser `QueryClient` (`staleTime: 60s`, `gcTime: 5m`, `retry: 1` for queries, `retry: 0` for mutations, `refetchOnWindowFocus: false`).
  - `next.config.mjs`: Security headers (`Content-Security-Policy`, `Content-Security-Policy-Report-Only`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`).
- **Backend:**
  - `TCL-NEXORA-ERP-API/authentication/drf_auth.py` (`HRMJWTAuthentication`) & `client.py` (`HRMAuthClient`): Validates HRM JWT via **3-tier cache**: (1) 30s in-process `LocalTTLCache` → (2) Redis cache capped by JWT `exp` → (3) HMAC-SHA256 signed HTTP POST to HRM `/api/auth/service/validate-token/`. Also checks `is_sid_revoked(sid)`.
  - `TCL-HRM-API/sync_provider/` ↔ `TCL-NEXORA-ERP-API/sync_consumer/` + `hrm_bridge/`: Syncs Company, Employee, Session Revocation (`session_events.py`), Notifications, Signatory, and Payroll Accounting events between HRM and ERP databases.

#### All Edge Cases in Session & HTTP Core

| # | Case / Scenario | Expected Behavior |
|---|---|---|
| 1 | **Access Token Expires Mid-Session (`401`)** | `authenticatedFetch` (or `window.fetch`) catches `401`, calls `refreshSession()` once (`POST /api/auth/token/refresh/` with HttpOnly cookie), stores new access token, and replays original request seamlessly. |
| 2 | **Endpoint Persistently Returns `401` (Even After Refresh)** | `_skipInterceptorRetry: true` ensures `authenticatedFetch` performs **exactly 1 refresh and 1 retry** (never a 3× cascade!), then throws `'Session expired'`. |
| 3 | **Two Browser Tabs Refresh Simultaneously** | Both send the same `hrm_refresh` cookie before rotation completes; HRM's `ROTATION_GRACE_SECONDS = 60` (`rotation_successor`) serves Tab 2 the new successor token instead of logging everyone out. |
| 4 | **New Tab Opened While Signed In** | New tab starts with empty `sessionStorage` (`sec_access_token` is null), sees `localStorage.auth_session === '1'`, calls `refreshSession()` using the shared HttpOnly cookie, and gets its own access token automatically. |
| 5 | **User Logs Out in Tab A While Tab B Is Open** | Tab A calls `POST /api/auth/logout/` (revokes `sid` in HRM + ERP + FCM), wipes `localStorage.auth_session`. Tab B receives the browser `storage` event, wipes its memory/sessionStorage token, and redirects to `/auth/sign-in`. |
| 6 | **Device Clock Is 1 Hour Ahead of Server** | On login/refresh, `learnClockSkew()` computes `payload.iat * 1000 - Date.now()` and saves `auth_clock_skew_ms`. `isTokenExpired()` compares against `serverNow()`, preventing false-expiry refresh storms. |
| 7 | **Backend Restarts / Network Offline / 502 / 429** | `refreshSession()` returns `REFRESH_UNAVAILABLE` (NOT `REFRESH_ENDED`), backs off `[15s, 30s, 60s, 120s]`, and **keeps the user signed in** so they don't lose unsaved form work! |
| 8 | **Third-Party `/api/` URL Called (e.g., Google Maps)** | `isTrustedApiUrl()` only trusts `BaseURL`, `ERP_BASE_URL`, and same-origin `/api/*` — never attaches `Authorization: Bearer` to external domains. |
| 9 | **Component Toast vs Global Fetch Interceptor Toast** | `AppProvidersWrapper` delays generic interceptor success toasts by 150ms; if the component calls `showToast('Specific message', 'success')`, `toast.js` cancels `window.__pendingInterceptorToasts` so you never see duplicate toasts. Excluded endpoints (`/api/nexora-ai/`, `preview=true`, `/auth/`, `/permission-check/`, `/notification/`) never auto-toast. |

---

### Part 3 — Real-Time Notifications & Live Permission Sync (`/notifications`)

**Business Problem Solved:** Delivers instant approval alerts, background report-export download links, and system announcements without heavy polling — AND acts as the **real-time transport channel** that pushes RBAC permission changes to every open browser tab.

#### Files to Know
- **Backend (`TCL-HRM-API/notification/`):**
  - `models.py`: `Notification` (`UUID`, `notification_type` [8 types], `title`, `description`, `link`, `company`), `UserNotification` (`notification` + `notification_to`, `read`, `read_at`, `push_sent`), `FCMDevice` (`android`/`ios`/`web`, `token`, `device_id`, `sid`, `is_active`).
  - `consumers.py` (`NotificationConsumer`): Authenticates via short-lived `/api/auth/ws-ticket/` (never puts JWT in WS URL on modern builds), joins BOTH `notifications_{user.id}` AND `PERMISSION_VERSION_GROUP`, sends initial 20 notifications + current `permission_version` on connect, handles `ping`→`pong` (25s heartbeat preventing Cloudflare 100s idle drops), and handles `fetch-notifications` queries (pagination, date range, `unread_only`, `search`).
- **Frontend:**
  - `src/context/AppNotificationContext.jsx`: Manages WS connection, reconnects with refresh-aware `getValidToken()`, sends 25s heartbeats, dispatches `applyPermissionVersion()` when `type === 'permission_version'` arrives!
  - `src/components/layout/TopNavigationBar/components/Notifications.jsx`: Bell icon + unread badge + quick dropdown.
  - `src/app/(admin)/notifications/page.jsx`: Full notification center (`SmartTableSection`, `NotificationFilters`, `ActionConfirmModal` for Mark All Read).
  - `src/components/notifications/WebPushPrompt.jsx` & `src/utils/webPush.js`: Firebase Web Push registration (piggybacks `fcm_token` on `refreshSession(extraBody)`).

#### Relations to Other Modules
- **Every HRM & ERP Approval/Report Module** creates `Notification` + `UserNotification` rows (ERP triggers HRM notifications via `sync_consumer/notifications.py`).
- **Day 2 (`Permissions`):** Editing any role/permission broadcasts `permission_version` over `NotificationConsumer`, updating `MenuPermissionContext` live!

#### All Cases & Scenarios
1. **Initial Connect & Offline Catch-Up:** Receives `type: "initial"` (first 20 notifications + `unread_count`) AND `type: "permission_version"`.
2. **Real-Time Push:** Receives `type: "new_notification"` → bell badge increments immediately.
3. **Search, Date Range & `Unread Only` Filters:** Sends WS `action: "fetch-notifications"` with `page`, `page_size`, `search`, `start_date`, `end_date`, `unread_only`. If `startDate > endDate`, `endDate` auto-clears.
4. **Pagination & `Mark All Read` Across Pages:** `hasUnread` checks `totalUnreadCount > 0 || notifications.some(n => !n.read)` so "Mark All Read" stays enabled even when all 20 items on Page 1 are read and unread items live on Page 2+.
5. **Notification Row Click — 2 Link Types:**
   - Contains `download-temp` (async background Excel/PDF report export): validates `isTrustedApiUrl(fullUrl)`, downloads via `authenticatedFetch`, extracts filename from `Content-Disposition`, triggers browser save via `downloadBlob`.
   - Regular link: opens via `openExternal(getAbsoluteUrl(link))`.
6. **WS Reconnect After Access Token Expires:** Uses `authManager.getValidAccessToken()` to refresh token before calling `/api/auth/ws-ticket/` so the socket recovers automatically without reloading the page.

---

### Part 4 — My Profile (`/profile`)

**Business Problem Solved:** Gives every employee a clean self-service dossier of their personal, organizational, contact, and address details + profile picture upload (synced across topbar & branding).

#### Files to Know
- **Backend:** `GET /api/auth/get-user-details/`, `POST /api/auth/update-profile/` (`TCL-HRM-API/authentication/views.py`).
- **Frontend:** `src/app/(admin)/profile/page.jsx` → `src/components/views/MyProfilePage.jsx`, `src/hooks/useProfileDetails.js`, `src/utils/profileApi.js`.

#### Relations to Other Modules
- Pulls live data from **Day 3 (`Company`, `Location`, `Department`, `Designation`)** and **Day 4 (`EmployeeBasicInformation`, `EmployeeContactInformation`)**.
- Dispatches window event `'profile-updated'` so **Topbar `ProfileDropdown`** and **`BrandingContext`** refresh immediately when the user uploads a new avatar.

#### All Cases & Scenarios
1. **Avatar Upload Validation:** Non-image file → warning toast; file `> 5MB` → danger toast; valid image → optimistic `URL.createObjectURL` preview (revoked on change/unmount to avoid memory leaks) → upload → single refetch on originating hook + sync event to sibling hooks (`ProfileDropdown`, `BrandingContext`).
2. **Post-Mutation Refresh Failure Recovery:** If `updateProfile`/`updateProfilePicture` succeeds on server but the immediate follow-up `GET` transiently fails, `fetchProfile()` returns `false` and lets the `profile-updated` listener retry automatically to recover state.
3. **Signed Cloudflare R2 URLs:** `withVersion(url)` detects `X-Amz-Signature` and does **NOT** append `?v=` cache-busters (modifying query params on a presigned R2 URL breaks the HMAC signature and returns `403`!).
4. **Click Avatar vs Click Camera Badge:** Clicking the avatar circle opens the full-size `AppModal` photo viewer; clicking the floating camera badge opens the hidden `<input type="file">`.
5. **Dark Mode & Missing Fields:** Uses Bootstrap theme variables (`var(--bs-tertiary-bg)`, `var(--bs-border-color)`, no hardcoded `bg-white`). Missing fields (including `employee_status`) render `—` cleanly rather than fabricating fake values.
6. **Copyable Fields & Mailto Links:** Emails render `mailto:` links + click-to-copy clipboard buttons with 2s checkmark confirmation.

---

### Part 5 — Settings (`/settings`) & Layout Engine

**Business Problem Solved:** Lets every user customize visual ergonomics (Light/Dark theme and 5 sidebar density modes) persistently per browser without requiring special RBAC grants.

#### Files to Know
- **Frontend:** `src/app/(admin)/settings/page.jsx` → `src/components/views/SettingsPage.jsx`, `src/context/useLayoutContext.jsx`, `src/assets/data/publicFeatures.js` (`PUBLIC_FEATURES = ['analytics', 'settings']`).

#### All Cases & Scenarios
1. **Public Access (No Grant Required):** Because `'settings'` is in `PUBLIC_FEATURES`, `export:menu` strips it from `menu-features.json` and `MenuPermissionContext` always allows it.
2. **Theme Modes (`light` / `dark`):** Toggles `data-bs-theme` on `<html>`, persists in `localStorage.__REBACK_NEXT_CONFIG__`, defaults to OS `prefers-color-scheme` on first visit.
3. **5 Sidebar Modes (`default`, `condensed`, `sm-hover`, `sm-hover-active`, `hidden`):** Note that below `1140px` viewport width, `activeMenuSize` automatically forces `'hidden'` (drawer mode).
4. **URL Query Override:** Passing `?layout_theme=dark&menu_size=condensed` overrides stored layout state on mount.
5. **Reset to Defaults:** Clicking Reset opens `ActionConfirmModal` before restoring defaults.

---

### Part 6 — Next.js Server Routes (`/api/menu-initialize` & `/api/pdf-preview`)

**Business Problem Solved:**
1. **`GET /api/menu-initialize`** (`src/app/api/menu-initialize/route.js`): Read-only JSON export of the frontend menu hierarchy (`extractMenuTree(MENU_ITEMS, isPublicFeature)`). Used by HRM's `manage.py sync_menu_features` / `reconcile_permissions` to diff what the frontend defines against Django's `Feature` table. *(Previously an unsafe unauthenticated boot-time POST; hardened into explicit `npm run export:menu` + Django CLI apply!)*
2. **`POST /api/pdf-preview` → `303` → `GET /api/pdf-preview/[ticket]/[filename]`** (`src/app/api/pdf-preview/route.js`, `[ticket]/[filename]/route.js`, `pdfPreviewUtils.js`):
   - **Why it exists:** Browser PDF tabs can't send `Authorization: Bearer` headers, and putting JWTs in `?token=` query strings leaks credentials into browser history, referrer headers, and nginx logs.
   - **How it works:** Frontend submits a hidden POST form with `{ source, id, token }` (named ERP docs like `purchase-order`, `voucher`, `sales-mushak`, `production-order`) OR `{ path, query, token }` (report hub exports). Server verifies `isAllowedPath()` (blocks `..`, `//`, `\`, and non-allowlisted prefixes), resolves `BaseURL` vs `ERP_BASE_URL` via `hostForPath()`, sets a path-scoped `HttpOnly; SameSite=Strict; Max-Age=300` cookie, and redirects (`303`) to the inline PDF GET route (supporting `Range` headers and `X-Content-Type-Options: nosniff`).

---

### Part 7 — Command Palette (`PageSearch`), `Nexora AI` Panel & Interactive `Guidance`

1. **Global Command Palette (`TopNavigationBar/components/PageSearch.jsx` + `src/assets/data/searchIndex.js`):**
   - Auto-builds searchable pages from `MENU_ITEMS` + `FEATURES_REGISTRY.keywords` + `SEARCH_TAB_ITEMS` (deep-link sub-tabs like `?step=module-gl`, `?tab=wip`) minus `EXCLUDED_HIDDEN_SEARCH_KEYS`.
   - Filters results strictly by the signed-in user's permissions and stores recent searches in `localStorage.tcl_recent_page_searches` (wiped on logout by `sessionCache.js`).
2. **Nexora AI Panel (`NexoraAIContext.jsx` + `nexoraAiApi.js` + `NexoraAIPanel`):**
   - Mounted at `(admin)/layout.jsx` root so streaming answers survive route navigation!
   - Lazy-loads conversation list only on first open; streams via **SSE-over-POST** (since native `EventSource` can't POST or send `Authorization: Bearer`); honors rate-limit `retryAt` countdowns; remembers last thread in `localStorage.nexora_ai_last_conversation` (cleared on sign-in so users never inherit someone else's thread); provides same-origin guarded `goTo(href)` that auto-closes the panel below `1440px` (`DOCK_BREAKPOINT`).
3. **Interactive Guidance Engine (`GuidanceContext.jsx` + `src/guidance/content/` — 250+ Guides):**
   - Zero cost until hovered/clicked (lazy chunk prefetching).
   - Press **`Shift+?`** anywhere (outside inputs) to open the current page's business guide, step-by-step tours, and live field beacons (`guideAnchor`).
   - Verified automatically by `src/__tests__/guidance.test.js` (checks every single anchor across all 250+ guides exists in real source code!).

---

### Part 8 — The 8 `@/core` Frontend Architectures (Your Map for Days 2–20)

Every screen in Days 2–20 uses ONE of these 8 engines from `src/core/index.js`:

| Arch | Engine Components | How Data Flows | When You'll See It |
|---|---|---|---|
| **A — Full Lifecycle CRUD** | `CrudListPage` + `CrudDetailsPage` + `CrudSubTable` + 3-Config (`module`, `detail`, `form`) | URL params → `useCrudList` (TanStack Query + `keepPreviousData` + `AbortController`) → Row click navigates to `/[id]` → `CrudDetailsPage` resolves 3-tier actions (RBAC + API method + backend `record.can_*`) | Day 2 (`erp-signatory-engine`), Day 4 (`employees`), Day 8 (`resignation`), Day 12 (`vendors`, `item`), Day 18 (`asset-management`) |
| **B — Master / Quick View** | `CrudListPage (isNavigation=false)` + `CrudFormModal` + `CrudDetailModal` | Zero `[id]` route; row click opens `CrudDetailModal`; Create/Edit driven purely by `form.config.js` + Zod | Day 2 (`erp-signatory-layers`), Day 7 (`salary-grade`), Day 10 (`voucher-type-management`), Day 12 (`vendor-types`) |
| **C — Report Hub** | `ReportHubPage` + `ReportExplorerFrame` + `createReportApi` | Auto-picks `BaseURL` (`isHrm: true`) or `ERP_BASE_URL` (`isHrm: false`); filter bar → preview → PDF via `/api/pdf-preview` or Excel blob | Days 4–20 (all 9 ERP report hubs + HRM report hubs) |
| **D — Multi-Line Document** | `RHFLineItemsGrid` (`editable` / `pick`) + `DocumentTotalsCard` + `CrudDocumentLinesSection` + `WorkflowActionModal` + `AccountingTraceCard` (`VoucherLink`) + `erpMoney` | Header + `useFieldArray` line items calculated with **BigInt `10^4` fixed-point math** (zero float drift) → workflow transitions (`Approve`/`Post`/`Cancel` with mandatory remarks) → links directly to Accounting GL voucher | Day 10–11 (`vouchers`, `payments`, `receipts`), Day 13–14 (`RFQ`, `PO`, `GRN`, `QC`, `Vendor Bill`), Day 16 (`Sales Orders/Invoices`), Day 17 (`BOM`, `Production Orders`), Day 19 (`IPC/RA/Contracts`) |
| **E — Workspace Hub** | `CrudWorkspaceHub` + `useWorkspaceScope()` + 1/2-level `CrudTabs` | Single `useBulkPagePermissions` call gates all tabs; shared company/project scope bar; `?tab=&sub_tab=` URL sync with zero tab remount bugs | Day 10–11 (`accounting-configuration`, `bank-reconciliation`, `cheque-management`), Day 15 (`stock-management`, `gl-reconciliation`), Day 19 (`construction`, `projects/[code]` 11-tab workspace) |
| **F — Singleton Config** | `CrudConfigPage` + `useCompanySolver` | 1-record-per-company settings & GL wiring; handles `404` uninitialized state and backend `id: "-1"` sentinel cleanly | Day 10 (`payroll-accounting-config`), Day 13 (`procurement-accounting-config`), Day 16 (`sales-configuration`), Day 17 (`production-configuration`) |
| **G — Tree / Grouped List** | `CrudTreeListPage` + `useLazyTree` + `CrudTreeTable` / `CrudGroupedTable` | Reuses 100% of `CrudListPage` chrome, swapping only table body for lazy tree or grouped subtotals + optional Flat toggle | Day 10 (`chart-of-accounts`), Day 18 (`work-breakdown`, `budget-items`), Day 19 (`structure/hierarchy`) |
| **H — Interactive Workbench** | `CrudWorkbenchPage` shell + custom domain canvas | Fail-closed RBAC + `companyScope` + KPI strip around custom canvases | Day 11 (`ChequePreview`), Day 13 (`SummaryForge`), Day 15 (`VarianceWaterfall`), Day 16 (`Collections` AR Allocator), Day 17 (`MRP`), Day 19 (`Cockpit`, `GanttChart`, `Kanban`) |

---

## 3. Developer Step-by-Step Hands-On Testing Playbook (Day 1)

Follow every step below in **Chrome with DevTools open** (**Network**, **Application**, and **Console** tabs) to prove every Day 1 behavior yourself.

### Pre-Flight Setup
1. Start **HRM Backend (`TCL-HRM-API`)** on `:8000`, **ERP Backend (`TCL-NEXORA-ERP-API`)** on `:4000`, and **Frontend (`TCL-HRM-SITE`)** via `npm run dev` on `http://localhost:3000`.
2. Open Chrome → `F12` (DevTools) → enable **Preserve log** in the **Network** tab.

---

### Suite A — Authentication Flows (Step by Step)

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **A1. Security Headers & Removed NextAuth** | Open `http://localhost:3000/auth/sign-in`. In DevTools **Network**, click the document request. Also visit `http://localhost:3000/api/auth/session`. | Document response headers MUST contain `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy` (`object-src 'none'; frame-ancestors 'self'`), and **NO** `X-Powered-By`. `/api/auth/session` MUST return **404**. |
| **A2. Invalid Credentials & Validation** | On `/auth/sign-in`, submit empty form → then submit wrong password. | Client Zod blocks empty submit inline. Wrong password hits `POST /api/auth/login/` → `401` (`Invalid credentials` — never reveals whether ID or password was wrong) → error displays under password field. |
| **A3. XSS `redirectTo` Protection** | Open `/auth/sign-in?redirectTo=javascript:alert(1)` and sign in with valid credentials. | Zero alert dialog pops; lands safely on `/dashboards/analytics` (`safeRedirectPath`). |
| **A4. Clean Sign-In & Storage Audit** | After signing in, open DevTools → **Application** → **Local Storage**, **Session Storage**, and **Cookies**. | **Session Storage:** `sec_access_token` holds the JWT. **Local Storage:** `auth_session = "1"`, user metadata — **ZERO** JWTs, **ZERO** `refresh_token`, **ZERO** `_backup_sec_*`. **Cookies (HRM origin):** `hrm_refresh` exists with **`HttpOnly ✓`**. In Console run `document.cookie` → `hrm_refresh` MUST NOT appear! |
| **A5. Sign-Up & Email Verification Cases** | Open an Incognito window → `/auth/sign-up`. Test: (1) Fake Employee ID → `400` error; (2) Already-registered employee → `400` error; (3) Valid HR-created employee without account → redirects to `/auth/verify-email` (`localStorage.pending_user_id` set). On `/auth/verify-email`, test wrong 6-digit code (verify failure; after 5 tries code burns) → click Resend → enter valid code → redirects to `/auth/sign-in`. | Verify `/auth/verify-email` opened with empty `pending_user_id` redirects back to `/auth/sign-up`. Check `AuthenticationLog` in HRM admin/DB shows `SIGNUP` and `VERIFICATION`. |
| **A6. Forced Password Change (`?required=1`)** | Sign in with an account where `HRMUser.must_change_password = True` (or test route `/auth/change-password?required=1`). | Login returns `password_change_required: true` with a 10-min scoped token and redirects to `/auth/change-password?required=1`. Confirm **"Back to Dashboard"** and footer dashboard links are **HIDDEN** and **"Sign Out"** is shown instead. Change password → redirects automatically to saved `post_password_change_redirect`. |
| **A7. Voluntary Change Password & "Forgot Current Password?"** | While logged in, visit `/auth/change-password`. (1) Type weak password → watch live 5-criteria checklist & 4-bar strength meter; (2) Submit wrong current password → confirm server error displays; (3) Click **"Forgot current password?"** → confirm **NO fake "instructions sent" toast** appears; instead the **Reset Forgotten Password** confirmation modal opens → click **Sign Out & Reset Password** → confirms session clears and navigates cleanly to `/auth/reset-password` (without bouncing back to dashboard!). | Confirm `POST /api/auth/logout/` ran before redirect and `/auth/reset-password` stays open ready for identifier entry. |
| **A8. Password Reset Flow** | On `/auth/reset-password`, submit a valid Employee ID/email → redirects to `/auth/reset-password-confirm` (`sessionStorage.reset_identifier` set). Enter 6-digit reset code + new matching password → redirects to `/auth/sign-in`. | Verify any *other* device/browser previously logged in as that user is immediately rejected (`auth_version` bumped!). |

---

### Suite B — Session Security, Silent Refresh & Cross-Service Auth

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **B1. New Tab Session Bootstrap** | While signed in on Tab 1, open `http://localhost:3000/dashboards/analytics` in a **brand-new Tab 2**. | Tab 2 starts with empty `sessionStorage`, sees `localStorage.auth_session = '1'`, silently calls `POST /api/auth/token/refresh/` (with HttpOnly cookie), stores a fresh `sec_access_token`, and loads cleanly without showing Sign-In. |
| **B2. Silent Refresh on Expired Access Token** | In DevTools → **Session Storage**, delete `sec_access_token` (keep `localStorage.auth_session = '1'`), then navigate to another menu (e.g., `/profile`). | Network shows `POST /api/auth/token/refresh/` (`200 OK`) followed immediately by `GET /api/auth/get-user-details/` (`200 OK`) — zero interruption, zero sign-in redirect! |
| **B3. Single Refresh Guarantee on Persistent 401** | In DevTools Network, block/mock an ERP API endpoint with `401` (or verify via `secureTokenManager.test.js`). | `POST /api/auth/token/refresh/` fires **at most ONCE** (never 2× or 3× cascade!). |
| **B4. Cross-Service ERP Token Validation** | Navigate to any ERP screen (e.g., `/accounting/chart-of-accounts` or `/vendor-management/vendors`). | Network shows request to `ERP_BASE_URL` (`:4000`) carrying the exact same `Authorization: Bearer <HRM JWT>`. ERP returns `200 OK` (validated via `HRMAuthClient` 3-tier cache). |
| **B5. Backend Blink / Offline Resilience** | Turn on DevTools Network **Offline** (or temporarily pause HRM `:8000`) while `sec_access_token` is cleared, and trigger a request. | `refreshSession()` enters `REFRESH_UNAVAILABLE` backoff (`15s → 30s → 60s → 120s`) — user stays on page and is **NOT** kicked to `/auth/sign-in`. Re-enable network → session resumes! |
| **B6. Multi-Tab Logout Sync & Server Revocation** | Keep Tab 1 and Tab 2 open. Click **Logout** in Tab 1's topbar profile dropdown. | Tab 1 fires `POST /api/auth/logout/`, clears storage, redirects to `/auth/sign-in`. **Tab 2 immediately redirects to `/auth/sign-in` too** via the `storage` event! Calling `POST /api/auth/token/refresh/` afterward returns `401`. |

---

### Suite C — Notifications & Live Permission Push

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **C1. WebSocket Ticket & Heartbeat** | Sign in and filter DevTools Network by **WS** + **Fetch/XHR** (`ws-ticket`). | Confirm `POST /api/auth/ws-ticket/` returns `{ ticket }`, then WS connects to `ws://.../ws/notifications/?ticket=...` (**no JWT in WS URL!**). Inspect WS **Messages**: first frames are `type: "initial"` and `type: "permission_version"`, followed by `ping`/`pong` every 25s. |
| **C2. Notification Center Filters** | Go to `/notifications`. Filter by **Start Date**, **End Date**, **Search text**, and toggle **Unread Only**. | Each change sends a WS frame `{"action": "fetch-notifications", ...}` and updates `SmartTableSection` + active filter chips. Setting `Start Date > End Date` auto-clears `End Date`. |
| **C3. Mark Read & Cross-Page `Mark All Read`** | Click a single unread row or its Mark Read action → confirm unread badge decrements. If unread notifications exist on Page 2 while Page 1 is all read, confirm **"Mark All Read"** button stays **enabled** (`totalUnreadCount > 0`) → click it → confirm `ActionConfirmModal` → marks all read. | Zero stale badge counts between topbar bell and `/notifications` header badge. |
| **C4. Report Download Notification (`download-temp`)** | Click a notification whose `link` contains `download-temp`. | Downloads file via `authenticatedFetch` (after `isTrustedApiUrl` check) and saves with the server's `Content-Disposition` filename. |

---

### Suite D — My Profile (`/profile`)

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **D1. Data Accuracy & Copy Actions** | Visit `/profile`. Verify Hero card + 4 sections (Personal, Employment & Org, Contact, Address). Click Copy button on email/phone. | Matches your `EmployeeBasicInformation` & `Company`/`Department`/`Designation`. Copy icon flips to green check for 2s. Missing fields show `—` (never fabricated `'Active'`). |
| **D2. Avatar Upload Validation & Single Refetch** | Click camera badge: (1) Pick a `.txt`/`.pdf` file → warning toast; (2) Pick an image `> 5MB` → danger toast; (3) Pick a valid PNG/JPG `< 5MB`. Watch DevTools **Network**! | `POST /api/auth/update-profile/` runs once, `MyProfilePage` refetches `GET /api/auth/get-user-details/` **ONCE** (not twice!), and topbar `ProfileDropdown` avatar updates simultaneously! |
| **D3. Photo Lightbox & Dark Mode Check** | Click the avatar circle (not camera icon) → photo modal opens. Toggle Dark Mode in Topbar (`ThemeModeToggle`). | All 5 cards + avatar badge + photo preview modal adapt cleanly to Dark Mode (zero blinding `bg-white` blocks). |

---

### Suite E — Settings (`/settings`), Command Palette, Guidance & Nexora AI

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **E1. Theme & Sidebar Persistence** | Visit `/settings`. Toggle **Dark Mode** and test all 5 sidebar layouts (`default`, `condensed`, `sm-hover`, `sm-hover-active`, `hidden`). Reload page (`F5`). | `localStorage.__REBACK_NEXT_CONFIG__` saves settings; theme (`data-bs-theme`) and sidebar survive reload. Resize window `< 1140px` → sidebar auto-switches to hidden drawer. Click **Reset Settings** → confirm modal restores defaults. |
| **E2. Command Palette (`PageSearch`)** | Click the Topbar Search box (or keyboard shortcut). Type `"GL wiring"`, `"payroll"`, or `"WIP"`. | Shows both sidebar menus AND deep-link sub-tabs (e.g., `Module GL Wiring -> ?step=module-gl`). Only shows pages you have RBAC access to! Selecting a page saves it to `localStorage.tcl_recent_page_searches`. |
| **E3. Interactive Guidance (`Shift+?`)** | On any refactored page (e.g., `/accounting/chart-of-accounts` or `/employees/employee`), press **`Shift+?`** (or click the Help button in `PageTitle`). | Opens the slide-over Guide Panel explaining the page's business rules, interactive step-by-step tour, and field beacons. |
| **E4. Nexora AI Panel (`:8100`)** | Click the Nexora AI button in the topbar. Send a message, then navigate to another menu mid-stream. | Conversation persists across navigation! Verify in Network that `/api/nexora-ai/` calls do NOT trigger noisy generic "Action completed successfully" interceptor toasts. |

---

### Suite F — Next.js Server API Routes (`/api/menu-initialize` & `/api/pdf-preview`)

| Step | Action to Perform | What to Check in UI & DevTools |
|---|---|---|
| **F1. Menu Tree Inspection** | Visit `http://localhost:3000/api/menu-initialize` in browser or PowerShell `Invoke-RestMethod http://localhost:3000/api/menu-initialize`. | Returns `{ success: true, publicItems: ['analytics', 'settings'], topLevelCount, features: { ... } }` — confirm `analytics` and `settings` are NOT inside `features`. |
| **F2. Valid PDF Preview Proxy** | Click any "Print / Preview PDF" button on a voucher, PO, or report hub. Inspect DevTools Network. | `POST /api/pdf-preview` returns **`303 See Other`** with `Set-Cookie: pdf_preview_<uuid>=...; Path=/api/pdf-preview/<uuid>/; Max-Age=300; HttpOnly; SameSite=Strict`. Browser follows to `GET /api/pdf-preview/<uuid>/<filename>.pdf` → renders PDF inline with zero JWT in URL! |
| **F3. Path-Traversal Rejection** | Test posting a disallowed path (`path=/api/auth/get-user-details/` or `path=/api/accounting/reports/../../secret`) to `/api/pdf-preview`. | Returns **`400 Bad Request`** (`PDF preview path is not permitted.`) immediately without touching backend! |

---

### Suite G — Automated Verification Commands (PowerShell)

```powershell
# 1. Day 1 Core + Regression Vitest Suite (fast: ~7s)
npx vitest run src/__tests__/secureTokenManager.test.js src/__tests__/day01PlatformFixes.test.jsx src/__tests__/sessionCache.test.js src/__tests__/erpArchitectureGuard.test.js src/__tests__/menuRegistryConsistency.test.js

# 2. TypeScript Check (~10s)
npx tsc --noEmit

# 3. Targeted ESLint on Day 1 files
npx next lint --file src/utils/secureTokenManager.js --file src/hooks/useProfileDetails.js --file src/components/views/MyProfilePage.jsx --file "src/app/(other)/auth/change-password/components/ChangePassword.jsx" --file "src/app/(admin)/notifications/page.jsx" --file src/app/api/pdf-preview/route.js

# 4. CodeRabbit CLI Review on Uncommitted Changes
& "C:\Users\ashra\AppData\Local\Programs\coderabbit\coderabbit.exe" review --agent --uncommitted --include-untracked

# 5. Playwright Day 1 Security E2E (sets fresh .auth/user.json and runs all 12 tests)
$env:E2E_USERNAME="<your_username>"
$env:E2E_PASSWORD="<your_password>"
npx playwright test tests/security.spec.js --project=Desktop-1920x1080
```

---

## 4. Day 1 Audit, Fixes, CodeRabbit & E2E Log

### 4.1 Code Review Fixes Applied (Red → Green TDD)

| ID | Severity | File(s) | Bug Found | Fix Applied | Proof |
|---|---|---|---|---|---|
| **D1-01** | **P1** | `src/app/(other)/auth/change-password/components/ChangePassword.jsx` | (1) "Forgot current password?" showed a fake "reset instructions sent" toast without calling any API; (2) `?required=1` forced-change mode still rendered dashboard links; (3) Backend `confirm_new_password` field errors were dropped (`new_password_confirm` mismatch). | Replaced with `ActionConfirmModal` that revokes/clears session and redirects to `/auth/reset-password`; hid dashboard links in forced-change mode (replaced with "Sign Out"); aliased `confirm_new_password` → `new_password_confirm`. | `day01PlatformFixes.test.jsx` |
| **D1-02** | **P1** | `src/utils/secureTokenManager.js` | `authenticatedFetch` called patched `window.fetch` without opt-out, causing a **3× token-refresh cascade** on persistent `401`. | Passed `_skipInterceptorRetry: true` from `authenticatedFetch` (stripped cleanly in `window.fetch` before `originalFetch`), preserving `AppProvidersWrapper` toasts while capping retries at **1 refresh + 1 retry**. | `secureTokenManager.test.js` |
| **D1-03** | **P2** | `src/hooks/useProfileDetails.js` & `src/components/views/MyProfilePage.jsx` | (1) Post-mutation `fetchProfile()` + `'profile-updated'` event double-fetched on the originating hook; (2) Preview blob URL never revoked; (3) Hardcoded `bg-white` broke Dark Mode; (4) `employee_status \|\| 'Active'` fabricated status. | Guarded originating listener with `activeDispatchSource` (only when `fetchProfile()` returns `true` so failures still recover!); revoked blob URLs in `useEffect`; switched cards/modals to theme variables; removed `'Active'` fallback. | `day01PlatformFixes.test.jsx` |
| **D1-04** | **P2** | `src/app/(admin)/notifications/page.jsx` | `hasUnread` checked only current page rows instead of `totalUnreadCount > 0`; `handleDownloadLink` skipped `isTrustedApiUrl`. | Changed to `totalUnreadCount > 0 \|\| notifications.some(n => !n.read)` and added `isTrustedApiUrl(fullUrl)` guard. | `day01PlatformFixes.test.jsx` |
| **D1-05** | **P2** | `src/app/api/pdf-preview/route.js` | `pdf_preview_<ticket>` cookie lacked explicit `Max-Age` TTL. *(Backlog note: `POST` + `GET` currently runs upstream PDF generation twice.)* | Added `Max-Age=300` to `Set-Cookie`. | `day01PlatformFixes.test.jsx` |
| **D1-06** | **P2 (Deferred)** | `src/utils/nexoraAiApi.js` | `:8100` sits outside `isTrustedApiUrl`, so server-revoked `401` doesn't attempt 1 silent refresh+retry. | Tracked for Day 20 / AI hardening pass. | — |

### 4.2 Verification Gate Summary
- **Vitest:** ✅ Baseline full suite `274/274` (`5,460/5,460` passed); Day 1 post-fix suite `5/5` (`204/204` passed in `7.2s`).
- **TypeScript (`tsc --noEmit`):** ✅ `0` errors.
- **Targeted ESLint:** ✅ `0` warnings, `0` errors across all 8 modified/added code files.
- **CodeRabbit CLI (`--uncommitted --include-untracked`):** ✅ Reviewed all 10 files — **0 critical · 0 major · 1 minor** (`src/hooks/useProfileDetails.js:33` — preserve recovery retry when post-mutation GET fails). Fixed and verified with a new unit test.
- **Playwright E2E (`tests/security.spec.js`, `Desktop-1920x1080`):** ✅ `4/4` non-credential checks passed (security headers, removed NextAuth 404, 403 sign-out, live HRM unsigned-call refusal); `6` signed-in tests require running once with `E2E_USERNAME`/`E2E_PASSWORD` to refresh `.auth/user.json` (cached state from Dec 3 expired).

---

## 5. Next Day Handoff
When ready, generate **`docs/20-day-system-mastery/day-02-permissions-signatory.md`** from [20-DAY-PLAN.md](./20-DAY-PLAN.md) covering **`Permissions` + `ERP Signatory`** across `TCL-HRM-API/manage_permissions`, `TCL-NEXORA-ERP-API/permission_manager` + `system_manager/signatory_layer`, and `TCL-HRM-SITE`.
