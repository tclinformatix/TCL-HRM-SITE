# System tests

Tests of the HRM product against a **running backend**, and for screen tests a running frontend.
Python, pytest and Playwright. They create and change real records, so run them on a local or staging
server only; any other address is refused.

## 1. Set up once

```powershell
cd tests\hrm-system-tests
if (-not (Test-Path .venv)) { py -3.11 -m venv .venv }   # Windows launcher: plain "python" may open the Microsoft Store
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m playwright install chromium
copy .env.example .env
```

Fill in `.env`. It has one login per job; the three may be the same account or three people.

| Keys | Who | Used for |
|---|---|---|
| `FLOW_ADMIN_USERNAME` / `PASSWORD` | superuser | first setup: company, HR account, HR permissions |
| `FLOW_HR_USERNAME` / `PASSWORD` | HR manager | everything else the suites do |
| `FLOW_EMPLOYEE_USERNAME` / `PASSWORD` | employee | checks your own employee account (optional) |

The single pair `FLOW_USERNAME` / `FLOW_PASSWORD` (CI secrets) is used for any pair you leave out.

## 2. Run

### Safest: a test database on this PC

```powershell
.venv\Scripts\python -m pytest tests\flows                       # with FLOW_USE_LOCAL_DB=1 in .env
.venv\Scripts\python tools\local_stack.py -- tests\flows          # the same, without that setting
.venv\Scripts\python tools\local_stack.py --fresh -- tests\flows  # empty the database first
```

The first run creates the database `sqa_flow_local`, migrates it and adds made-up admin, HR and employee
accounts and the permissions. **Later runs reuse it** and only apply new migrations. Set
`FLOW_LOCAL_DB_PASSWORD` in `.env` so it is not asked each time. Your own servers and databases are not
touched. It needs the `TCL-HRM-API` folder next to this repository (or `FLOW_HRM_API_DIR`), its `venv`,
its `.env`, and PostgreSQL and Redis on this PC. With `nexora-erp` next to it, an ERP starts too, so
approval and payroll flows run (`--no-erp` leaves it out).

Use `--fresh` before a release, or when old records get in the way: a month's payroll can only be paid once,
so a second run in the same month reports those steps as Blocked. `--temporary` creates a new database and
deletes it afterwards (for a pipeline); `--repeat 3` does that three times in a row.

Screen tests use the frontends you already run on ports 3000 (old) and 3001 (new); their API calls are sent
to the local backend.

### Against your own servers

The addresses come from `.env` (old frontend on port 3000, new on 3001, backend on 8000). Check which
database your backend uses before you run: a local server can point at a shared one.

```powershell
.venv\Scripts\python -m pytest --fe old                      # everything, old frontend
.venv\Scripts\python -m pytest --fe both                     # old and new, and compare them
.venv\Scripts\python -m pytest -m smoke --fe old             # the critical checks
.venv\Scripts\python -m pytest tests\modules\employee --fe old   # one area
.venv\Scripts\python -m pytest tests\flows\self_service --fe old # one kind of flow
```

### Smoke tests

```powershell
.venv\Scripts\python -m pytest -m "smoke and readonly"      # changes nothing

$env:FLOW_SMOKE_WRITES="1"                                  # allow only the create-and-delete checks
.venv\Scripts\python -m pytest -m smoke_crud
Remove-Item Env:FLOW_SMOKE_WRITES
```

Every HRM page (read-only, about the slowest of these):

```powershell
.venv\Scripts\python -m pytest -m "pages and readonly"
```

Is the ERP set up for HR (read-only)? Approval layers for every request type, and payroll accounting:

```powershell
.venv\Scripts\python -m pytest -m "erp_ready and readonly"
```

No pipeline is set up for these tests yet: run them from this PC.

`smoke_crud` saves one record of each payroll setup type (salary grade, allowance, deduction, bonus and loan
type, payroll group) in the company `SQA HRM Test Company`, reads it, changes it and deletes it. The records
are inactive and unused. The audit history keeps a line for each step. If a delete fails, the test names the
record so it can be removed by hand.

### Against staging (read-only)

**Test data stays on your PC.** A shared server (staging) is read-only for these tests: only the checks that
create nothing run there, and the rest are left out with a message. Everything else runs on the test database
above. `FLOW_USE_LOCAL_DB=0` runs against the server in `.env` (read-only if shared).

`$env:FLOW_ALLOW_WRITES="1"` lets a run create records on the server in `.env`. It leaves test data there.

**On each push:** no smoke test runs, backend or frontend; a push only triggers the secret scan (plus build/unit-test CI and deploy on `staging`/`production`), and `smoke` is started by hand.

## 3. The order of the flows

```
onboarding        admin sets up the company -> creates HR -> HR hires -> the employee signs in
hr_setup          HR sets the company up, screen by screen (kept for the next flows)
self_service      the employee files each request -> two signatories decide it        (needs ERP)
signatory_rules   override and time-limit rules of approvals                          (needs ERP)
hr_cycle          a month's payroll to payslip; a role opens and closes a page        (needs ERP)
```

Run `hr_setup` once before the ERP flows, or set `FLOW_AUTO_SETUP=1` to let them build it.

## 4. What is where

```
tests/hrm-system-tests/
  conftest.py              command-line options, the browser, the results
  pytest.ini  ruff.toml    test discovery, markers, code style
  .env.example             every setting, explained
  core/                    shared code, no tests
    api_client.py            calls the backend and signs in
    config.py                reads .env and the options; refuses unsafe addresses
    session.py               puts a signed-in session in the browser
    people.py                test company, roles, hiring and removing employees
    approvals.py             sets up who approves what in the ERP
    payroll_books.py         ERP accounting a payroll run needs
    entities.py              records the module tests create, and their removal
    employee_data.py         sample data for the employee record sections
    contract_registry.py     what each screen should show and call
    ui_helpers.py ui_forms.py  filling and reading screens
    waits.py                 waiting for the screen instead of sleeping
    bulk.py parity.py profiles.py verdicts.py  Excel uploads, old/new comparison, levels
    report.py test_meta.py   the Markdown results and the case details in them
    cleanup.py               removes records a crashed run left
  adapters/                the differences between the old and new frontend
  tests/
    conftest.py              fixtures: admin_api, hr_api, org, people, employee, md, approvals
    api/                     helpers and the API list that other suites read; the API tests are in TCL-HRM-API/qa_tests
    modules/                 one area at a time: auth, roles, business_company, employee, core_hr
    flows/                   whole journeys, one step per test (see section 3)
    sweeps/hr_pages/         opens every HRM page as HR
  framework_tests/         tests of core/ itself, offline
  tools/
    local_stack.py           temporary backend for a run
    local_settings.py        the Django settings that backend uses
    api_inventory.py         rebuilds data/operations.json
  docs/                    local stack by hand, flaky policy, testability requests
  reports/                 one .md per test file of the last run (ignored by git)
```

## 5. Read the result

| Level | Meaning | Fails the run |
|---|---|:---:|
| Defect | an assertion failed | yes |
| Parity difference | the new frontend behaves differently from the old | yes |
| Advisory | a usability or hardening note | no |
| `xfail` | a known product defect | no |

A run writes Markdown only: no screenshots, traces or logs. Git ignores both places.

| File | Content |
|---|---|
| `reports\<test file>.md` | every test of that file in the last run: ID, link, expected result, actual result |
| `..\full-test-result.md` | failed tests and known bugs only, to send to developers |

`full-test-result.md` has a section for the system tests and one for the browser tests. A run updates only its
own section and only the tests it ran; a test that passes is removed.

After a crashed run, `python -m core.cleanup` lists leftovers and `--apply` removes them. Companies cannot be
deleted, so the test companies are kept and reused; employees with an approved loan or advance cannot be
deleted either.

## 6. Add or improve a test

1. **Pick the place.** One area: `tests/modules/<area>/`. A journey across steps: `tests/flows/<name>/`
   (one class per journey, one method per step; a failed step skips the rest, `test_99` still runs).
2. **Reuse fixtures** (`hr_api`, `org`, `people`, `employee`). Do not sign in or create a company by hand.
3. **Own your data.** Create what you need, name it `SQAFlow ...`, remove it afterwards.
4. **One behaviour per test**, with a name that says it. Give it a case ID with `flow_case`.
5. **Wait for events** (a response, an element), never a fixed time.
6. **A product bug** stays visible: `@pytest.mark.xfail(strict=True, reason="Known defect: ...")`. The run
   turns red when it is fixed, which is the signal to remove the mark.
7. **A frontend difference** goes in `adapters/`, not in an `if` inside a test.
8. **A new or removed endpoint:** `python tools\api_inventory.py`.
9. Before a push: `python -m ruff check .` and `python -m pytest framework_tests`.

## 7. Limits

* Regularization needs a day the nightly job marked absent; encashment needs earned leave. Both skip with
  that reason until then.
* HRM has no final settlement or clearance module; a salary hold stands in for it.
* The API sweep proves that every operation refuses strangers and survives bad input, not that each one
  does its job. That is what the module and flow tests are for.
* Known product defects are the `xfail` reasons in the code and `TCL-HRM-API/tests/qa_tests/api/data/known_defects.json`.

## API and unit tests

They are in the backend repository, `TCL-HRM-API/tests/qa_tests/`. `core/`, `tests/api/helpers.py`, `tests/api/data/operations.json` and `hrm-shared/environments.json` exist in both places: change both copies together.
