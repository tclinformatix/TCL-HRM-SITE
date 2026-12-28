# Dashboards — 01 Employee Workspace (`/dashboards/analytics`): Manual & Automation Test Design

**Route:** `/dashboards/analytics`
**RBAC Feature Keys:** `analytics:view` (route), `my-leave-requests:create`, `attendance-regularization-request:create`, `my-attendance-report:view`
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 18 (`TC-EW-001` through `TC-EW-008` + `TC-EW-V3-001` through `TC-EW-V3-010`)

| ID | Checklist Cat | Scope |
| --- | --- | --- |
| `TC-EW-001` | Cat 1 & 2 | Page heading (`Employee Workspace`), manifest + `me/summary`, `me/calendar`, `me/attendance`, `me/requests`, `me/pay-forecast`, `me/org-graph` APIs |
| `TC-EW-002` | Cat 2 & 5 | Welcome card identity/shift facts, Attendance KPI tiles & daily table, Pay Forecast section, and Reporting Line OrgChart render cleanly |
| `TC-EW-003` | Cat 3 | Attendance `RangeControl` presets (`This week` / `Last month` / `Last 90 days`) re-query `GET /api/dashboard/me/attendance/` with updated dates |
| `TC-EW-004` | Cat 3 | Compact Calendar month prev/next re-queries `GET /api/dashboard/me/calendar/` and day click updates day-event panel |
| `TC-EW-005` | Cat 3 & 5 | My Requests kind filter pills filter visible rows cleanly & Reporting Line depth (`1`..`4`) re-queries `GET /api/dashboard/me/org-graph/?depth=` |
| `TC-EW-006` | Cat 1 & 4 | Approval Center displays pending queue, Reject blocks empty comment, Approve & Reject submit to `/api/signatory/*/approve|reject/` |
| `TC-EW-007` | Cat 1 & 4 | Apply Leave / Regularize buttons open action modals cleanly and dismiss without crashing |
| `TC-EW-008` | Cat 5 | Payslip / Attendance PDF export controls trigger expected download/preview endpoints |
| `TC-EW-V3-001` | Cat 2 & 6 | Empty approvals & empty requests render clean empty states without crashing |
| `TC-EW-V3-002` | Cat 6 | HTTP 500 on manifest / widget endpoints and network abort degrade gracefully |
| `TC-EW-V3-003` | Cat 6 | Loading indicator displays while manifest is pending and clears once resolved |
| `TC-EW-V3-004` | Cat 7 | Unauthenticated user redirected to `/auth/sign-in` |
| `TC-EW-V3-005` | Cat 7 | Authenticated user with `analytics: view=false` sees Access Denied |
| `TC-EW-V3-006` | Cat 7 | Restricted user (`analytics: view=true` only, no `my-leave-requests:create` / `attendance-regularization-request:create`) hides Apply Leave & Regularize actions |
| `TC-EW-V3-007` | Cat 3 & 4 | Hard Reload preserves Employee Workspace cleanly without stale error state |
| `TC-EW-V3-008` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow |
| `TC-EW-V3-009` | Cat 8 | Responsive Matrix — Laptop (`12"`–`16"`) & Desktop (`FHD`–`4K`) zero horizontal overflow |
| `TC-EW-V3-010` | Cat 6, 7 & 8 | Mid-session HTTP 401 expiry degrades gracefully + zero critical console errors |
