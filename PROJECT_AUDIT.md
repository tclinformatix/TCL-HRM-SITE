# NEXORA Frontend Project Explanation and Audit

## 1) Project Overview

This repository is a Next.js 14 App Router frontend for an HRM system. It contains:

- A large admin panel with many feature modules (attendance, payroll, leave, employees, permissions, etc.)
- Auth routes and API routes under `src/app/api`
- Shared UI components under `src/components`
- Permission/menu and layout state via React contexts and hooks
- SCSS-based layout/theme system controlled by HTML data attributes

Primary runtime model:

- Route groups:
  - `(admin)` for authenticated dashboard pages
  - `(other)` for auth/public pages
- Global providers in root layout (`SessionProvider`, layout context, notification context, menu permission context)
- Sidebar/topbar shell from admin layout
- Permission-gated rendering for pages/features through `usePermissions` / `PageAccessGuard`

## 2) High-Level Architecture

### App Structure

- `src/app/layout.jsx`: global shell, splash screen, top loader, provider bootstrap
- `src/app/(admin)/layout.jsx`: authenticated dashboard scaffold
- `src/app/(other)/auth/*`: sign-in, sign-up, password, verification flows
- `src/app/api/*`: Next.js route handlers for auth and menu initialization

### State and Providers

- `LayoutProvider` (`src/context/useLayoutContext.jsx`):
  - Controls theme/topbar/menu-size via HTML attributes (`data-menu-size`, etc.)
  - Controls mobile backdrop (`sidebar-enable` class)
- `MenuPermissionProvider` (`src/context/MenuPermissionContext.jsx`):
  - Loads and filters menu by permission
  - Wraps children with `MenuAPIInitializer`
- `NotificationProvider` for toast/notification state
- `SessionProvider` from `next-auth/react` is mounted globally

### Navigation and Layout

- Top bar: `src/components/layout/TopNavigationBar/page.jsx`
- Left sidebar: `src/components/layout/VerticalNavigationBar/page.jsx`
- Menu rendering logic: `src/components/layout/VerticalNavigationBar/components/AppMenu.jsx`

### API and Auth

- NextAuth credentials config in `src/app/api/auth/[...nextauth]/options.js`
- Custom token/session system in `src/utils/secureTokenManager.js` + `src/utils/api.js`
- Auth guard wrapper uses custom `authUtils.ensureValidSession()`

### Styling

- Global SCSS entry: `src/assets/scss/app.scss`
- Layout behavior tied to menu-size attributes in `src/assets/scss/structure/_vertical.scss`

## 3) Measured Codebase Signals

- JS/JSX files: 210
- Admin pages (`page.jsx` under `(admin)`): 97
- Internal hard reload navigation usages (`window.location.href`): 20
- Multiple very large page files:
  - `src/app/(admin)/payroll/payroll-run-management/page.jsx`: 8302 lines
  - `src/app/(admin)/employees/employee-list/page.jsx`: 6153 lines
  - `src/app/(admin)/business-company/company-department/page.jsx`: 5668 lines

These numbers indicate a high-maintenance monolith tendency in UI layer organization.

## 4) Inconsistencies and Problems (Prioritized)

## Critical

1. Security risk: hardcoded credentials and auth secret

- Evidence:
  - `src/app/api/auth/[...nextauth]/options.js` line 4 (`fakeUsers` with plaintext password)
  - `src/app/api/auth/[...nextauth]/options.js` line 40 (hardcoded `secret`)
- Impact:
  - Credentials and secret in code are a production security vulnerability
  - Encourages non-rotating secret management and accidental leakage

2. NextAuth session/jwt maxAge uses milliseconds but comments indicate seconds

- Evidence:
  - `src/app/api/auth/[...nextauth]/options.js` lines 84 and 88
- Impact:
  - `next-auth` expects seconds; current values are $1000\times$ larger than intended
  - Session expiry behavior becomes inconsistent and potentially dangerously long

3. Mixed authentication paradigms without a clear source of truth

- Evidence:
  - NextAuth provider mounted: `src/components/wrappers/AppProvidersWrapper.jsx` line 61
  - Custom auth checks used for route protection: `src/components/wrappers/AuthProtectionWrapper.jsx` line 20
  - Custom token engine: `src/utils/api.js` and `src/utils/secureTokenManager.js`
- Impact:
  - Two parallel auth systems increase bug surface and security drift
  - Harder debugging of “logged in but redirected” or stale session edge cases

## High

4. Duplicate menu API initialization paths (double initialization risk)

- Evidence:
  - Global initializer in root layout: `src/app/layout.jsx` line 84
  - Context-level initializer wrapper: `src/context/MenuPermissionContext.jsx` line 18
- Impact:
  - Duplicate startup side effects and additional API churn
  - Harder to reason about when menu permission setup is complete

5. Sidebar/menu navigation forces hard page reloads for internal links

- Evidence:
  - `src/components/layout/VerticalNavigationBar/components/AppMenu.jsx` line 107 (`window.location.href = cleanUrl`)
- Impact:
  - Loses client state, context continuity, and smooth App Router transitions
  - Can create perceived sidebar toggle/reset issues after each navigation

6. Active menu highlighting can fail on initial render

- Evidence:
  - `src/components/layout/VerticalNavigationBar/components/AppMenu.jsx` lines 161 and 217
- Why:
  - `previousPathnameRef` starts as current pathname, then effect returns early if unchanged
- Impact:
  - On first load or direct route entry, active menu/expanded parents may not be set

7. Sidebar toggle state model is incomplete/inconsistent across modes

- Evidence:
  - `src/components/layout/TopNavigationBar/components/LeftSideBarToggle.jsx` lines 20-22 only handle `hidden`, `default`, `condensed`
  - Yet supported menu modes include `sm-hover` and `sm-hover-active` in settings/SCSS
- Impact:
  - Transitions between sidebar states are not uniformly handled
  - Users can get confusing behavior when switching menu mode and toggling from topbar

## Medium

8. Reusability issue: duplicated permission/menu business logic in multiple layers

- Evidence:
  - Repeated `PUBLIC_MENU_ITEMS` constants and similar helpers in:
    - `src/hooks/useMenuPermissions.js`
    - `src/utils/menuApiService.js`
    - `src/utils/secureMenuApiService.js`
    - `src/app/api/menu-initialize/route.js`
- Impact:
  - Any rule change must be updated in multiple places
  - High probability of drift between frontend hook, client service, and server route behavior

9. Naming and structure inconsistencies that reduce maintainability

- Evidence:
  - Typo-like helper import path: `src/helpers/Manu.js` (used by `AppMenu`)
  - Form components folder named `src/components/from` used widely in auth pages
- Impact:
  - Slows onboarding and increases accidental duplicate utilities

10. Very large page components indicate low UI composability

- Evidence:
  - Multiple pages exceed 3000-8000 lines (see measured signals)
- Impact:
  - Difficult to test, review, and reuse logic
  - Regression risk grows when changing feature behavior

## Low

11. TypeScript strict mode configured while implementation is effectively JS-only

- Evidence:
  - `tsconfig.json` has `strict: true`
  - Source has 0 `.ts/.tsx` files under `src`
- Impact:
  - Team may assume strict type safety that does not exist in app code

## 5) Sidebar Toggling: Root Cause Summary

Observed contributors to sidebar inconsistency:

- Menu state machine is implicit (string values) instead of explicit finite transitions
- Toggle handlers are split and partial:
  - topbar toggle handles only subset of states
  - hover toggle independently mutates menu-size and viewport behavior
- Internal hard reload navigation resets client-side dynamics frequently
- Active-menu initialization on first route can be skipped

Net effect: users may see unpredictable side menu open/collapse state across navigation and screen-size changes.

## 6) Reusability and Architecture Improvement Plan

1. Choose one auth strategy and remove the other

- Either fully standardize on NextAuth session/JWT callbacks or fully on custom token manager
- Remove duplicated guards/providers once chosen

2. Centralize permission/menu domain logic

- Create one shared permission config module for:
  - public menu keys
  - menu filtering
  - dictionary extraction

3. Replace hard reload navigation with App Router navigation

- Use `next/link` or router push for internal sidebar links
- Keep hard navigation only for external links

4. Build explicit sidebar state machine

- Define allowed transitions between `default`, `condensed`, `hidden`, `sm-hover`, `sm-hover-active`
- Route all toggle interactions through one reducer or state transition utility

5. Refactor large pages into feature modules

- Extract:
  - API hooks
  - table/form sections
  - modal logic
  - validation schemas

6. Security hardening

- Move all secrets to environment variables
- Remove fake user/password code from runtime auth config
- Correct NextAuth `maxAge` units to seconds

## 7) Suggested Immediate Fix Order

1. Remove hardcoded auth secret and fake credentials
2. Fix NextAuth `maxAge` units
3. Consolidate auth approach and guards
4. Remove duplicate menu initialization path
5. Replace sidebar internal hard reload navigation
6. Implement sidebar state transition utility
7. Normalize naming (`Manu`/`from`) and begin page decomposition
