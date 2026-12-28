# Signatory Layers — Plain-English Test Guide (29 Tests)

| # | Test ID | What This Test Verifies (Plain English) |
|---|---|---|
| 1 | `TC-SL-001` | Step 1 opens with "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and hits GET /fetch-companies/. |
| 2 | `TC-SL-002` | Step 1 Companies search, Page 2 pagination, and rows-per-page (50) send exact query params and update the table. |
| 3 | `TC-SL-003` | Clicking "View Locations" drills into Step 2 ("Locations — <company>"), hits GET /fetch-locations/, and supports search & pagination. |
| 4 | `TC-SL-004` | Clicking "View Leave Types" drills into Step 3 ("Leave Types & Approval Workflows"), and Back/breadcrumb pills return cleanly. |
| 5 | `TC-SL-005` | Expanding a Leave Type loads its 6-column layers table, Expand All/Collapse All toggles cleanly, and empty policies show "Add First Layer". |
| 6 | `TC-SL-006` | Clicking a signatory chip or "+1 more" badge opens SignatoryListModal with all assigned employees and closes via Close/Esc. |
| 7 | `TC-SL-007` | Clicking Feature Audit History opens the audit modal, hits GET /model-history/, displays change logs, and closes cleanly. |
| 8 | `TC-SL-008` | Create Signatory Layer modal validates required signatories, dismisses via Cancel/Esc/(x), and submits POST /create/ -> Details. |
| 9 | `TC-SL-009` | Bulk Create Signatory Layers validates policies & layers, adds/removes Layer 2 dynamically, and submits POST /bulk-create/. |
| 10 | `TC-SL-010` | Step 3 Row Actions shows View/Edit/History/Delete; Edit modal loads GET /201/detail/ and saves toggled signatories via PATCH /201/update/. |
| 11 | `TC-SL-011` | Step 3 Row Actions opens Record Audit History (GET /201/history/) and Delete modal cancels cleanly then confirms DELETE /201/delete/. |
| 12 | `TC-SL-012` | Details page displays title, "Signatory Layer Configuration", 7-column "Assigned Signatories" table, and Back reconstructs Step 3 URL. |
| 13 | `TC-SL-013` | Details page Actions dropdown completes Edit (PATCH), Record Audit History (GET), and Delete (Cancel + Confirm -> Step 3). |
| 14 | `TC-SL-V3-001` | Empty states at Step 1 (Companies), Step 2 (Locations), and Step 3 (Leave Types) show clean messages without crashing. |
| 15 | `TC-SL-V3-002` | HTTP 500 fetch errors, HTTP 400 create/update errors, and network aborts stay crash-free without white screens. |
| 16 | `TC-SL-V3-003` | Loading spinners show cleanly while Step 1, Step 3, policy layers, and Details API calls are pending and clear once loaded. |
| 17 | `TC-SL-V3-004` | Unauthenticated user visiting /leave-management/signatory-layers redirects to /auth/sign-in. |
| 18 | `TC-SL-V3-005` | User without view permission sees Access Denied and zero company/layer data. |
| 19 | `TC-SL-V3-006` | Read-only user drills down to Step 3 & Details while Bulk Create, Add Layer, Feature Audit History, Edit, and Delete are hidden. |
| 20 | `TC-SL-V3-007` | Step 1 and Step 2 table headers strictly display "Companies" and "Locations — <company>" with exactly 1 visible table per step. |
| 21 | `TC-SL-V3-008` | Create modal preserves selected signatories on HTTP 400 and prevents duplicate POST calls during slow submit. |
| 22 | `TC-SL-V3-009` | Hard Reload preserves Step 3 URL, Browser Back returns Step 3 -> Step 2 -> Step 1, and Edit->Create leaves zero stale state. |
| 23 | `TC-SL-V3-010` | Mobile and Tablet viewports (360px to 1024px) render with zero horizontal overflow. |
| 24 | `TC-SL-V3-011` | 12" to 16" Laptop viewports render with zero horizontal overflow. |
| 25 | `TC-SL-V3-012` | 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors render with zero horizontal overflow. |
| 26 | `TC-SL-V3-013` | Zero critical browser console or runtime page errors occur across the full Signatory Layers journey. |
| 27 | `TC-SL-V3-014` | HTTP 400 on Edit PATCH /201/update/ and HTTP 500 on Delete /201/delete/ keep modal/UI crash-free. |
| 28 | `TC-SL-V3-015` | Invalid Signatory Layer ID (/999999 -> HTTP 404) and mid-session HTTP 401 expiry degrade gracefully without crashing. |
| 29 | `TC-SL-V3-016` | XSS/quote/Bengali search queries execute safely with zero script injection. |
