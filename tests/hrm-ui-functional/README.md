# Nexora HRM — Frontend UI Automation Suite (`tests/hrm-ui-functional`)

Enterprise Playwright UI automation suite covering **14 HRM modules (84 active sub-modules, 1,818 tests)** across both the stable baseline (`http://localhost:3000`) and the refactored `@/core` frontend (`http://localhost:3001`).

All tests run with **100% mocked network responses** (`page.route()` API whitelists) for deterministic, zero-DB CI/CD execution across Official Frontend Checklist Categories 1–8.

---

## Standard Directory Layout

Every module and sub-module follows a strict, uniform SQA convention:

```text
tests/hrm-ui-functional/
├── README.md                  # Architecture & execution reference
├── run-all.ps1                # Master launcher (all 14 modules or single module)
└── <module>/
    ├── QA_CHECKLIST.md        # Module QA coverage & verification checklist (Cat 1-8)
    ├── runner.js              # Playwright runner + dual report generator
    ├── run.ps1                # PowerShell entry point (-Url, -Feature, -Note)
    ├── helpers/
    │   └── <module>_test_base.js
    └── <NN>_<submodule>/
        ├── <submodule>.spec.js   # Single authoritative Playwright spec (no duplicate split files)
        ├── TEST_DESIGN.md        # Manual & automation test design specification
        ├── TEST_GUIDE.md         # Single-line test case reference & quick commands
        └── BUG_REPORT.md         # Auto-generated latest defect report for this sub-module
```

---

## Module Inventory (14 Modules / 84 Sub-Modules)

| Module | Sub-Modules | Runner |
| :--- | :---: | :--- |
| `attendance` | 9 | `tests/hrm-ui-functional/attendance/run.ps1` |
| `business-company` | 9 | `tests/hrm-ui-functional/business-company/run.ps1` |
| `core-hr` | 1 | `tests/hrm-ui-functional/core-hr/run.ps1` |
| `dashboards` | 4 | `tests/hrm-ui-functional/dashboards/run.ps1` |
| `employees` | 9 | `tests/hrm-ui-functional/employees/run.ps1` |
| `investment` | 2 | `tests/hrm-ui-functional/investment/run.ps1` |
| `leave` | 8 | `tests/hrm-ui-functional/leave/run.ps1` |
| `loan` | 7 | `tests/hrm-ui-functional/loan/run.ps1` |
| `mess-fooding` | 2 | `tests/hrm-ui-functional/mess-fooding/run.ps1` |
| `offboarding` | 5 | `tests/hrm-ui-functional/offboarding/run.ps1` |
| `payroll` | 9 | `tests/hrm-ui-functional/payroll/run.ps1` |
| `promotion-appraisal` | 5 | `tests/hrm-ui-functional/promotion-appraisal/run.ps1` |
| `salary` | 6 | `tests/hrm-ui-functional/salary/run.ps1` |
| `salary-advance` | 8 | `tests/hrm-ui-functional/salary-advance/run.ps1` |

---

## Execution Commands (From the folder that holds `TCL-HRM-SITE-TEST`)

```powershell
# Run ALL 14 HRM UI modules
.\TCL-HRM-SITE-TEST\tests\hrm-ui-functional\run-all.ps1 -Url "http://localhost:3000" -Module "all"
.\TCL-HRM-SITE-TEST\tests\hrm-ui-functional\run-all.ps1 -Url "http://localhost:3001" -Module "all"

# Run a SINGLE module
.\TCL-HRM-SITE-TEST\tests\hrm-ui-functional\run-all.ps1 -Url "http://localhost:3001" -Module "attendance"

# Run a SINGLE sub-module
.\TCL-HRM-SITE-TEST\tests\hrm-ui-functional\attendance\run.ps1 -Url "http://localhost:3001" -Feature "01_workshifts"
```

---

## Results

`npx playwright test` writes Markdown only: no screenshots or traces.

* `tests/hrm-ui-functional/reports/<test file>.md`: every test of that file in the last run.
* `tests/full-test-result.md`: failed tests and known bugs only, to send to developers.

The older `run.ps1` / `runner.js` scripts still write their own per-module `BUG_REPORT.md` instead.
