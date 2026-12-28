# Business & Company — 08 Employee ID Settings: Manual & Automation Test Design

**Module:** Business & Company → Employee ID Settings (`/business-company/employee-id-settings`)
**API Base:** `/api/business_company/company-employee-id-settings/`
**RBAC Feature Key:** `employee-id-settings` (`view`, `create`, `update`, `delete`, `preview`, `generate`, `analysis`, `audit-view`, `audit-view-model`)
**Target Frontends:** Old Stable (`http://localhost:3000`) & New `@/core` (`http://localhost:3001`)
**Total Automated Tests:** 22 (`TC-EIDS-001` through `TC-EIDS-010` + `TC-EIDS-V3-001` through `TC-EIDS-V3-012`)

---

## 1. Dual-Architecture Parity Matrix

| Capability | Old Stable (`:3000`) | New `@/core` (`:3001`) |
| --- | --- | --- |
| Page Heading | `Employee ID Settings Management` | `Employee ID Settings` |
| Table Card Title | `Employee ID Formats & Sequence Rules` | `Employee ID Formats & Sequence Rules` |
| Table Columns (8) | `Company`, `ID Format Template`, `Prefixes Enabled`, `Length & Padding`, `Start #`, `Case Style`, `Sample Preview`, `Status` | Identical |
| Filters | `Company *`, `ID Format`, `Status` (`is_active`) | `Company *`, `ID Format Template`, `Status` (`is_active`) |
| Toolbar Create Button | `Create ID Settings` | `Create Employee ID Settings` |
| Modal Submit Button | `Create Settings` (`POST /create/` -> `201` -> `/701`) | Identical |
| Specialized Row Modals | `Analyze Sequence`, `Test Preview`, `Generate Employee ID` | Identical |
| Details Page Actions | `Edit`, `Record Audit History`, `Delete` + Sandbox (`Analyze`, `Preview`, `Generate`) | Identical |

---

## 2. Test Case Inventory (Checklist Categories 1–8)

| ID | Checklist Cat | Title |
| --- | --- | --- |
| `TC-EIDS-001` | Cat 1 & 2 | Page heading, Filters minimized by default, initial `/utils/` & `/fetch-all/` APIs |
| `TC-EIDS-002` | Cat 3 | Company `*` switch, ID Format & Status filters send exact params; Reset & collapsed chip `(x)` clear |
| `TC-EIDS-003` | Cat 1 & 4 | Feature Audit History modal opens, hits `GET /model-history/`, Search/Reset & closes |
| `TC-EIDS-004` | Cat 1 & 4 | Create modal mandatory `*` vs optional fields, Live Sample Preview banner, validation & dismiss |
| `TC-EIDS-005` | Cat 1 & 4 | Create Employee ID Settings valid submit sends exact `POST /create/` payload -> Details `/701` |
| `TC-EIDS-006` | Cat 5 | Table displays all 8 columns, Search API (`search=`), Page 2 pagination & Rows-per-page `50` |
| `TC-EIDS-007` | Cat 1, 4 & 5 | Row Actions: `Analyze Sequence` (`GET /701/analyze-existing-ids/`), `Test Preview` (`POST /preview/`), `Generate Employee ID` (`POST /generate-employee-id/`), `Record Audit History` |
| `TC-EIDS-008` | Cat 1, 2 & 5 | Row click opens Details (`/701`), renders format specs & sample preview, Back returns to list |
| `TC-EIDS-009` | Cat 1 & 4 | Details Actions -> Edit (`PATCH /701/update/`), Record Audit History (`GET /701/history/`), Delete Cancel + Confirm (`DELETE /701/delete/`) |
| `TC-EIDS-010` | Cat 4 & 6 | Invalid format template without `{id_number}` triggers warning / validation guard without submitting |
| `TC-EIDS-V3-001` | Cat 2 & 6 | Empty state renders cleanly without crashing |
| `TC-EIDS-V3-002` | Cat 6 | HTTP 500 fetch, HTTP 400 create/update, HTTP 500 delete, and network abort stay crash-free |
| `TC-EIDS-V3-003` | Cat 6 | Loading spinners appear during pending fetch & clear cleanly once resolved |
| `TC-EIDS-V3-004` | Cat 7 | Unauthenticated user redirected to `/auth/sign-in` |
| `TC-EIDS-V3-005` | Cat 7 | Authenticated user with `view: false` sees Access Denied & zero records |
| `TC-EIDS-V3-006` | Cat 7 | Read-only user (`view: true` only) sees list/details while Create, Edit, Delete, Generate & History are hidden |
| `TC-EIDS-V3-007` | Cat 2 | Table card header strictly displays `Employee ID Formats & Sequence Rules` and exactly 1 visible table |
| `TC-EIDS-V3-008` | Cat 4 | Create modal preserves data on HTTP 400 & double-submit lock prevents duplicate `POST /create/` |
| `TC-EIDS-V3-009` | Cat 3 & 4 | Filter resets Page 2 -> Page 1, Hard Reload preserves list, Browser Back returns cleanly from Details |
| `TC-EIDS-V3-010` | Cat 8 | Responsive Matrix — Mobile & Tablet (`360px` to `1024px`) zero horizontal overflow |
| `TC-EIDS-V3-011` | Cat 8 | Responsive Matrix — Laptop (`12"`–`16"`) & Desktop (`FHD`–`4K`) zero horizontal overflow |
| `TC-EIDS-V3-012` | Cat 4, 6, 7 & 8 | Invalid ID `/999999` (404), Mid-session 401, XSS/Bengali search safety, and zero critical console errors |
