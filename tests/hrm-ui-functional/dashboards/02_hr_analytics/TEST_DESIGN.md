# Dashboards — 02 HR Analytics (`/dashboards/hr-analytics`): Manual & Automation Test Design

**Route:** `/dashboards/hr-analytics`
**RBAC Feature Keys:** `hr-analytics:view` (route), `hr-dashboard:view` (widgets), `payroll-reports:view` (optional PayrollStrip)
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 18 (`TC-HRA-001` through `TC-HRA-008` + `TC-HRA-V3-001` through `TC-HRA-V3-010`)

| ID | Checklist Cat | Scope |
| --- | --- | --- |
| `TC-HRA-001` | Cat 1 & 2 | Page heading (`HR Analytics`), manifest + workforce/attendance/leave/data-quality APIs |
| `TC-HRA-002` | Cat 2 & 5 | 12-tile KPI Rail (Headcount/Joiners/Leavers/Attendance/Coverage/On Leave), Data Quality scorecard & PayrollStrip render |
| `TC-HRA-003` | Cat 3 | ScopeBar Company / Granularity / Date Range changes re-query HR analytics endpoints |
| `TC-HRA-004` | Cat 3 & 5 | OutOfOfficeBand tabs (`On leave` / `Applied` / `Absent`) and Workforce composition dropdown switch cleanly |
| `TC-HRA-005` | Cat 1 & 4 | Clicking KPI tile opens `KpiDetailModal` cleanly and dismisses without crashing |
| `TC-HRA-006` | Cat 1 & 5 | Expanding collapsible Reporting Structure (`HierarchyBoard`) lazily fetches `GET /api/dashboard/hr/hierarchy/` |
| `TC-HRA-007` | Cat 1 & 4 | Refresh button triggers fresh queries & Inline Approve in ActionCenterBand hits signatory endpoint |
| `TC-HRA-008` | Cat 5 | Conditional PayrollStrip hides cleanly when `payroll` tab is omitted from manifest |
| `TC-HRA-V3-001` | Cat 2 & 6 | Zero-employee / empty HR data renders clean empty states without crashing |
| `TC-HRA-V3-002` | Cat 6 | HTTP 500 on manifest / HR summary and network abort degrade gracefully |
| `TC-HRA-V3-003` | Cat 6 | Loading indicator displays while manifest is pending and clears cleanly |
| `TC-HRA-V3-004` | Cat 7 | Unauthenticated user redirected to `/auth/sign-in` |
| `TC-HRA-V3-005` | Cat 7 | Authenticated user with `hr-analytics: view=false` sees Access Denied |
| `TC-HRA-V3-006` | Cat 7 | Restricted user (`hr-analytics: view=true` only, no exports) sees analytics while export actions are omitted |
| `TC-HRA-V3-007` | Cat 3 & 4 | Hard Reload preserves HR Analytics cleanly |
| `TC-HRA-V3-008` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow |
| `TC-HRA-V3-009` | Cat 8 | Responsive Matrix — Laptop (`12"`–`16"`) & Desktop (`FHD`–`4K`) zero horizontal overflow |
| `TC-HRA-V3-010` | Cat 6, 7 & 8 | Mid-session HTTP 401 expiry degrades gracefully + zero critical console errors |
