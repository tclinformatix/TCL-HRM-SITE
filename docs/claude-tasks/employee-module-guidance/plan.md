# Implementation

## Phase 0–1
- [x] Deep research, findings file
- [x] User decisions (scope, work-shift order, screenshots, delivery)
- [x] Plan approved
- [x] User go-ahead to start coding

## Phase 2a — UI guidance (Nexora Frontend, branch `feature/guidance-employees`)
Per page: anchors → `src/guidance/content/employees/<key>.guide.js` → registry line → browser check, before moving on.

- [x] Vitest baseline; create the branch
- [x] `book.js`: insert the six `/detail` keys after their list pages in Part 4
- [x] 1. `add-employee` — wizard, 11 steps (7 mandatory); anchors on sidebar steps, step fields, footer buttons
- [x] 2. `employee` — list, filters, Export Report modal, bulk upload
- [x] 3. `employee/detail` — header actions, profile card, 9 tabs, edit modals
- [x] 4. `employee-salary-structures`
- [x] 5. `employee-salary-structures/detail`
- [x] 6. `employee-allowances` (page folder `employee-benefits/`)
- [x] 7. `employee-allowances/detail`
- [x] 8. `employee-deductions`
- [x] 9. `employee-deductions/detail`
- [x] 10. `employee-hierarchy` — three tabs, four modals
- [x] 11. `employee-working-location-transfer-request`
- [x] 12. `employee-working-location-transfer-request/detail`
- [x] 13. `employee-working-location-transfer-management`
- [x] 14. `employee-working-location-transfer-management/detail`
- [x] 15. `employee-reports` — add optional `guideId` to `src/components/reports/ReportHub.jsx`
- [x] `mask` on every table, profile card and name/ID/phone/address/bank/salary field
- [ ] Vitest and lint (changed files only)

## Phase 2b — User guide
- [ ] Preflight (dev server, auth, Playwright, `pdftotext`)
- [ ] Preview `npm run guide:pdf -- --part people`; review
- [ ] Build the whole book; review cover, contents, Part 4 divider, 15 chapters, index, masks

## Phase 2c — Developer docs (`Nexora Developer Documentations/`)
- [ ] `NEXORA FRONTEND/ui-guidance/03-components-api.md`: `ReportHub` `guideId`
- [ ] `02-content-schema.md`: anchors table (report hub, wizard steps, detail tabs)
- [ ] `04-howto-add-guidance-to-a-page.md`: wizard and report-hub sections
- [ ] `index.md`: coverage note
- [ ] Research note: status `final`, defects and dispositions
- [ ] Regenerate `INDEX.md`; `check_links.py` reports 0 problems

## Phase 3 — Verification matrix
- [ ] Vitest count; lint clean on changed files
- [ ] Browser checklist per page at 1366 px and 390 px, dark mode, Esc; `scrollWidth <= innerWidth` values
- [ ] PDF: page count, `Tagged: yes`, pages reviewed, `@@` count = 0
- [ ] Dev book: links and index

## Phase 4 — Report
- [ ] Coverage n of N, files changed per repo, evidence, open questions, next pages (`generate-documents`, then Part 5)
