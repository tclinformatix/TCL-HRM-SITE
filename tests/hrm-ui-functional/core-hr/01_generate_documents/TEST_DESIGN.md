# Core HR — 01 Generate Documents: Manual & Automation Test Design

**Module:** Core HR → Generate Documents (`/core-hr/generate-documents`)
**API Base:** `/api/core_hr/document-templates/`, `/api/core_hr/document-generations/`
**RBAC Feature Key:** `generate-documents` (`view`, `export`)
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 22 (`TC-GD-001` through `TC-GD-010` + `TC-GD-V3-001` through `TC-GD-V3-012`)

---

## 1. Dual-Architecture Parity Matrix

| Capability | Old Stable (`:3000`) | New `@/core` (`:3001`) |
| --- | --- | --- |
| Page Heading | `Document Templates` | `Document Templates` (`subName: Core HR`) |
| Card Header | `All Document Templates` | `All Document Templates` |
| Data Fetching | Eager mount fetches (templates + employees + dropdowns) | Lazy modal fetches via TanStack Query |
| RBAC `export: false` | Inline danger alert (`You do not have permission to generate documents`) | Toast + `"View Only"` badge on template cards |
| Step 1 Modal | `Existing Employees` vs `New Employee` | Identical |
| Step 2A Existing Employees | Search + Company -> Location -> Department + Select All / Deselect All | Identical (with cascading filter resets & union Select All) |
| Step 2B New Employee | 10 Mandatory `*` + 9 Optional fields, Salary Structure `৳` info card | Identical (with RHF + Zod validation & Retry Download) |
| Download Endpoint | `POST /download-appointment-docx/` (DOCX single / ZIP bulk) | Identical |

---

## 2. Test Case Inventory (Checklist Categories 1–8)

| ID | Checklist Cat | Title |
| --- | --- | --- |
| `TC-GD-001` | Cat 1 & 2 | Page heading (`Document Templates`), `All Document Templates` card grid, initial `GET /document-templates/` API |
| `TC-GD-002` | Cat 3 | Client-side Template Search (`Search templates...`) filters by name/description and shows `"No Templates Found"` |
| `TC-GD-003` | Cat 1 & 4 | Clicking a template opens `Generate: Appointment Letter` Step 1 modal (`Existing Employees` / `New Employee`), keyboard access & dismiss |
| `TC-GD-004` | Cat 3 & 5 | Existing Employees Step 2A: search by name/ID, cascading Company -> Location -> Department filters, Select All & Deselect All |
| `TC-GD-005` | Cat 1 & 5 | Existing Employee Single Generation sends `POST /create_for_existing_employee/` (`{ employee_id, template }`) + `POST /download-appointment-docx/` -> Complete |
| `TC-GD-006` | Cat 1 & 5 | Existing Employees Bulk Generation sends `POST /create_for_existing_employee/` (`{ employee_ids, template }`) + ZIP download with `X-Total-Requested`/`X-Successful` headers |
| `TC-GD-007` | Cat 1 & 4 | New Employee Step 2B: verifies all 10 mandatory `*` vs optional fields, cascading Company -> Location -> Department/Designation/Reports To, and Salary Structure `৳` info card |
| `TC-GD-008` | Cat 4 | New Employee validation blocks missing mandatory fields and `hiring_date > joining_date` without calling `POST /create_for_new_employee/` |
| `TC-GD-009` | Cat 1 & 5 | New Employee valid submission hits `POST /create_for_new_employee/` + `POST /download-appointment-docx/` and displays `"Document Generation Complete!"` |
| `TC-GD-010` | Cat 6 | Download Step failure (HTTP 500 on `download-appointment-docx`) stays crash-free and displays error / Retry Download cleanly |
| `TC-GD-V3-001` | Cat 2 & 6 | Empty templates list (`[]`) renders `"No Templates Found"` without crashing |
| `TC-GD-V3-002` | Cat 6 | HTTP 500 on templates fetch, HTTP 400 on create generation, and network abort stay crash-free |
| `TC-GD-V3-003` | Cat 6 | Loading indicator appears while `GET /document-templates/` is pending and clears cleanly once resolved |
| `TC-GD-V3-004` | Cat 7 | Unauthenticated user accessing `/core-hr/generate-documents` redirects to `/auth/sign-in` |
| `TC-GD-V3-005` | Cat 7 | Authenticated user with `generate-documents: view=false` sees Access Denied and zero templates |
| `TC-GD-V3-006` | Cat 7 | Read-only user (`view=true, export=false`) sees template cards but clicking a template blocks generation (alert/toast, zero modal/POST) |
| `TC-GD-V3-007` | Cat 4 | Double-submit lock prevents duplicate `POST /create_for_existing_employee/` on slow submit |
| `TC-GD-V3-008` | Cat 3 & 4 | Hard Reload preserves template gallery & reopening modal starts cleanly at Step 1 without stale selections |
| `TC-GD-V3-009` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow |
| `TC-GD-V3-010` | Cat 8 | Responsive Matrix — Laptop (`12"`–`16"`) & Desktop (`FHD`–`4K`) zero horizontal overflow |
| `TC-GD-V3-011` | Cat 6 & 7 | Mid-session HTTP 401 expiry degrades gracefully without crashing |
| `TC-GD-V3-012` | Cat 4, 6 & 8 | Security & Special Character Search Safety (XSS/quotes/Bengali) + zero critical console errors |
