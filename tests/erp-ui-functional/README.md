# ERP screen tests

Playwright tests of the ERP pages with a **faked server**: nothing is read from or saved to a real one.

`pages.spec.js` checks every ERP page that needs no record id: it opens without errors, calls only
addresses the ERP has, fits a desktop and a phone, and its create form opens, lines up, repeats nothing
and does not send an empty save. A new page is picked up automatically.

```bash
# from the repository root, with E2E_USERNAME and E2E_PASSWORD set
E2E_TARGET=staging npx playwright test tests/erp-ui-functional --project=Desktop-1920x1080
```

After the ERP's routes change, copy `nexora-erp/tests/qa_tests/api/data/operations.json` to
`data/erp_operations.json`.

Not covered yet: detail pages (they need a record), list contents, filters and actions on each page.
