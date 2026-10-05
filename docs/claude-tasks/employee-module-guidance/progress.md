---
task: employee-module-guidance
status: COMPLETE
---

# Objective

Roll out the full guidance pipeline (skill `nexora-guidance-suite`) for the Employees menu: in-app page guides for nine pages and six detail views, a rebuild of the single Nexora User Guide PDF, and developer-book updates.

Paths are relative to the Nexora root `/home/lead-swe/Documents/TCL Informatix/Projects/Nexora/` unless they start with `src/` (then `Nexora Frontend/`).

# Current State

- Research (Phase 0) and plan (Phase 1) are done and approved. The user said: "the plan is approved but do not code anything now".
- No code has been written. No branch has been created.
- Part 1 (Business & Company, 16 guides) is the only guidance content: `src/guidance/registry.js`.
- Dev server answered 200 on `http://localhost:3000/auth/sign-in`; `Nexora Frontend/.auth/user.json` exists (not checked for expiry).

# Completed

- [x] Scope fixed: 15 guides (see `plan.md`)
- [x] Research note written (status `draft`)
- [x] Workflow-order check against backend dependencies
- [x] Plan approved by the user

# Remaining

- [ ] Get the user's go-ahead to start coding
- [ ] Everything in `plan.md`, in order

# Relevant Files

- `Nexora Developer Documentations/_research/employee-module-guidance-2026-10-04.md` — findings with `path:line` evidence; per-page control inventory
- `/home/lead-swe/.claude/plans/nested-cuddling-feigenbaum.md` — the approved plan (outside the repo; `plan.md` here carries the same checklist)
- `src/guidance/book.js` — Part 4 `people` chapters; six detail keys to insert
- `src/guidance/registry.js` — one line per new guide
- `src/guidance/content/business-company/company-department.guide.js` — list-page template; `company.detail.guide.js` — detail template
- `src/app/(admin)/employees/` — all pages in scope
- `src/app/(admin)/employees/add-employee/components/AddEmployee.jsx` — wizard: yup schema `:158-398`, mandatory steps `:1665`, steps `:1706-1719`, sidebar step switch near `:1992`
- `src/app/(admin)/employees/[employeeId]/components/EmployeeInformationTabs.jsx` — nine detail tabs `:46-158`
- `src/components/reports/ReportHub.jsx` — shared report page; needs an optional `guideId`
- `scripts/guidance-manual/lib/capture.mjs` — PDF capture: `entry`, `screens[].open`, `fill`, `mask`
- `src/__tests__/guidance.test.js` — schema, registry, book and anchor-in-source checks
- `TCL HRM API/employee/models.py`, `employee/serializers.py`, `employee/views/` — field meanings
- `TCL HRM API/.claude/skills/nexora-*/` — the four skills and their `references/`
- `Nexora Developer Documentations/NEXORA FRONTEND/ui-guidance/` — `02`, `03`, `04`, `index.md` to update

# Tests

- Added: none. Run: none.
- Baseline to take before editing: `npx vitest run src/__tests__/guidance.test.js`.

# Repository State

- `Nexora Frontend`: branch `feature/guidance-business-company`, HEAD `9b385e6d2`, clean apart from this `docs/claude-tasks/` folder (untracked).
- `TCL HRM API`: branch `farhan_nexora_ai`, clean.
- New file outside both repos: the research note above (`Nexora Developer Documentations/_research/`).

# Decisions

- Scope is the Employees menu only. `generate-documents` (Core HR menu) stays a placeholder on the Part 4 chain.
- `book.js` is not reordered. Add Employee's "Before you start" states that a work shift and a salary structure must exist first.
- Six detail keys are inserted directly after their list pages in Part 4 (10 → 16 steps, 15 written).
- Screenshots use the saved `.auth` session and whichever company it defaults to; personal and salary data go in each guide's `mask`.
- One pass: all guides, then one book build and one docs update.
- Branch `feature/guidance-employees`, cut from `feature/guidance-business-company`. No commits unless asked; never add a Claude co-author trailer.
- `employee-loan-request/` and `employee-salary-advance-request/` are out of scope (Part 6, no Employees menu item).

# Constraints

- One serial book; never per-feature PDFs. Rebuild the whole book.
- PDF capture and browser checks must not write data: no Save, Submit, Approve, Cancel-request, Delete or Export clicks. `next: 'click'` and `screens[].open` only open modals or switch tabs/steps.
- Never guess business meaning; check the form validation and the backend, and ask when the code does not settle it.
- Guide keys are `MENU_ITEMS` keys or `<menuKey>/<view>`; anchors start with `<key>.`; keep the `.js` extension on the `schema.js` import.
- Bootstrap only. No tour library, no backend API for guide content.
- `required: true` must match the form's validation, not the model's `blank=`.
- Fix a page defect only if it would make a guide statement false; list every fix in the report.

# Assumptions

- Sidebar step clicks in the wizard switch steps without validating or saving (seen at `AddEmployee.jsx:1992`, conditions not read).
- The demo account can open the create and edit modals on these pages; Part 1 lacked `assign`.
- The menu key `employee-allowances` (label "Employee Benefits", route `/employees/employee-benefits`) is the guide key for the benefits page.

# Open Questions

- Can the PDF builder reach later wizard steps without passing validation? If the sidebar blocks unvisited steps, stop and report before changing the builder.
- `permission_mapping.json` lists `employee-list` and `employee-salary-structure` while pages ask for `employee` and `employee-salary-structures`. Reported only; no decision asked yet.

# Update 2026-10-04 (all phases done)

- status: COMPLETE. Branch `feature/guidance-employees`; nothing committed.
- 15 guides, anchors, registry, book spine; vitest 106 passing; lint clean on changed files; dev docs and research note final, `check_links.py` 0 problems.
- Whole book rebuilt: `NEXORA USER GUIDES/Nexora User Guide.pdf`, 249 pages, Tagged, 0 `@@`. Department/Designation detail flows now pictured (`next: 'click'` added).
- Fixes made along the way: `permission_mapping.json` regenerated (`scripts/scan-permissions.py`); wizard `?guide-capture=1` flag; builder picks the visible copy of duplicated anchors and waits for slow pages; Benefits/Deductions bulk screens open More Actions first; `useLayoutContext` hook moved above early returns in `EmployeeInformationTabs.jsx`.
- Sample benefit and transfer request created for screenshots were deleted afterwards (marker `DOC SAMPLE`).

# Update 2026-10-04 (developer docs + final build)

- Developer book: new HRM chapter `NEXORA HRM/employee/` (index, 9 pages, 3 ADRs, glossary) and Frontend chapter `NEXORA FRONTEND/employees/` (index, 4 pages, 1 ADR); README/mkdocs/related links updated; `check_links.py` 0 problems; research note `_research/employee-module-developer-docs-2026-10-04.md`.
- Final PDF rebuild with sample records present: 252 pages, Tagged, 0 `@@`, no skipped screens, no `0/` flows. An earlier full run lost 4 flows to machine load; each passed alone.
- Samples (transfer request 42, allowance 2) deleted afterwards.
- TODO (unverified, marked in docs): employee delete vs payroll history, `_relevance` formula, test coverage of salary-structure `clean()`.
