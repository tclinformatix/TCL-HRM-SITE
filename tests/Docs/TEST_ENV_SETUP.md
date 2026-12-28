# Test Environment Setup

For your first day. Use **PowerShell** (the VS Code terminal). More detail: [TESTING.md](../../TESTING.md).

**Order:** install (2) → check (3) → test on staging (4). Sections 5 to 7 show how to run one test or a group.

## 1. What is where

```
TCL-HRM-SITE-TEST/              <- "repo root"
  tests/
    hrm-system-tests/           Python tests against a real server
      .env                      your settings and passwords (you create it, never commit it)
      tests/smoke/              quick health checks
      tests/flows/              full business journeys (create data)
      tests/modules/            one area at a time: auth, roles, company, employee, core HR
    hrm-ui-functional/          browser tests of the screens, one folder per module
    hrm-shared/                 server addresses and shared helpers
```

| You want to test | Work in |
|---|---|
| A screen (layout, form, button) | `tests/hrm-ui-functional/<module>/` |
| A business journey | `tests/hrm-system-tests/tests/` |
| A backend API, calculation or rule | `TCL-HRM-API/tests/qa_tests/` (backend repository) |

## 2. Install (first time only)

You need **Git**, **Python 3.11** and **Node.js** (24 is what we use).

**About folders:** `cd` moves into a folder. `..` means "one folder up", so `cd ..\..` goes up two folders:
from `tests\hrm-system-tests` back to the repo root. Each block below starts and ends at the repo root,
so you can paste them one after another.

### A. Python tests

```powershell
cd tests\hrm-system-tests
py -3.11 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m playwright install chromium
copy .env.example .env
cd ..\..        # back to the repo root
```

Run `copy` only once: running it again replaces your `.env`.

### B. Browser tests

```powershell
npm ci
npx playwright install chromium
```

### C. API and unit tests

They live in the backend repository, in `TCL-HRM-API/tests/qa_tests/`. Its `README.md` says how to set up and run them.
The tests in this repository do not need `TCL-HRM-API` on your PC when they run against staging.

## 3. Check the setup works

This needs no server and no account, and changes nothing:

```powershell
cd tests\hrm-system-tests
.venv\Scripts\python -m pytest framework_tests
cd ..\..
```

All passed means Python is ready.

## 4. Test on staging

Staging is the shared test server. You do **not** need `TCL-HRM-API`, a database or a local frontend.
**Ask the team first:** only one person may run tests on staging at a time.

### Step 1: fill in `tests\hrm-system-tests\.env`

Set these lines (remove the `#` if there is one). Ask your team lead for the accounts.

```
E2E_TARGET=staging
FLOW_USE_LOCAL_DB=0
FLOW_HR_USERNAME=
FLOW_HR_PASSWORD=
FLOW_ADMIN_USERNAME=
FLOW_ADMIN_PASSWORD=
```

`E2E_TARGET=staging` sets all three staging addresses (screen, backend, ERP). The browser tests read this
file too.

### Step 2: safe check (changes nothing)

```powershell
cd tests\hrm-system-tests
.venv\Scripts\python -m pytest -m "smoke and readonly"
```

If sign-in fails here, fix the account before going on.

### Step 3: allow the tests to create data

Only for flows, module tests and API tests. Add to `.env`:

```
FLOW_ALLOW_WRITES=1
FLOW_OWN_COMPANY=1
```

A full flow run then makes a **new company** for itself. A company **cannot be deleted**, so do not run it
just to try. The tests write the new company and its HR and employee logins into your `.env`.

### Step 4: run

```powershell
.venv\Scripts\python -m pytest tests\flows                # all business flows (long)
.venv\Scripts\python -m pytest tests\flows\hr_setup       # one flow folder, same company as last time
.venv\Scripts\python -m pytest tests\modules\employee     # one module
cd ..\..
npx playwright test --project=Desktop-1920x1080           # browser tests, 40 to 90 minutes
```

### Step 5: read the result and clean up

| File | What is in it |
|---|---|
| `tests\full-test-result.md` | Failed tests and known bugs |
| `tests\hrm-system-tests\reports\` | Every Python test with expected and actual result |
| `tests\hrm-ui-functional\reports\` | The same for browser tests |

If a run stopped in the middle, remove the leftover test records:

```powershell
cd tests\hrm-system-tests
.venv\Scripts\python -m core.cleanup            # only lists them
.venv\Scripts\python -m core.cleanup --apply    # removes them
cd ..\..
```

## 5. Run one Python test or a group

From `tests\hrm-system-tests`:

| What | Command |
|---|---|
| One file | `.venv\Scripts\python -m pytest tests\modules\employee\test_records_api.py` |
| Tests with a word in the name | `.venv\Scripts\python -m pytest tests\modules\employee -k create` |
| One test | copy its name from the output: `.venv\Scripts\python -m pytest "<file>::<test name>"` |
| One module | `.venv\Scripts\python -m pytest tests\modules\employee` |
| Every page opens | `.venv\Scripts\python -m pytest -m "pages and readonly"` |
| All business flows | `.venv\Scripts\python -m pytest tests\flows` |

Add `--collect-only -q` to any command to **list** the tests without running them.

Flows and module tests **create data**: on staging, do step 3 of section 4 first.

## 6. Run one browser test or a group

From the **repo root**. They sign in with your HR account; server answers are faked.

| What | Command |
|---|---|
| One file | `npx playwright test tests/hrm-ui-functional/leave/01_leave_policy/leave_policy.spec.js --project=Desktop-1920x1080` |
| One test by ID | `npx playwright test tests/hrm-ui-functional/leave -g "TC-LP-001:" --project=Desktop-1920x1080` |
| One module | `npx playwright test tests/hrm-ui-functional/leave --project=Desktop-1920x1080` |
| All modules | `npx playwright test --project=Desktop-1920x1080` (40 to 90 minutes) |

Keep the `:` after the ID, or the whole group matches. Without `--project`, every test runs once for each screen size, so it takes many times longer.
Add `--list` to see the tests without running them.

## 7. API and unit tests

Run them from the backend repository: see `TCL-HRM-API/tests/qa_tests/README.md`.

## 8. Rules

- Run **one** test run at a time on staging.
- Never commit `.env` or share passwords.
- Change test files only, not the application code.

## 9. Common problems

| Problem | Fix |
|---|---|
| Unit tests show `no tests ran` | `TCL-HRM-API` is missing or section 2C was skipped |
| `python` is not recognised | Use `py -3.11` or `.venv\Scripts\python` |
| Browser "Executable doesn't exist" | Run the `playwright install chromium` step again |
| It asks for a database password | Set `FLOW_USE_LOCAL_DB=0` in `.env` |
| Sign-in fails | Check the account and `E2E_TARGET` in `.env` |
| `npm ci` says `EPERM` | Stop the running `npm run dev`, then run it again |
