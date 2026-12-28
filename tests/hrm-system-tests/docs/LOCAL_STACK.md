# Set up and run the system tests on your own PC

Everything stays on this PC: your own database, your own backend and your own frontends. Nothing is
sent to staging.

## What you need

| Item | Notes |
|------|-------|
| This repository and `TCL-HRM-API` side by side | or set `FLOW_HRM_API_DIR` |
| Node, Python 3.11 or newer | |
| PostgreSQL on this PC (port 5432) | you need the password of a user that may create databases |
| Redis on this PC (port 6379) | |
| `venv` and `.env` in `TCL-HRM-API` | the backend's usual setup |
| `nexora-erp` next to this repository, with its `venv` and `.env` | approvals and payroll; `--no-erp` without it |
| Old frontend (`TCL-HRM-SITE`) | only for `--fe old` |

## 1. Set up once

From the root of this repository:

```powershell
npm ci                                        # stop the dev server of this folder first
npx playwright install chromium
cd tests\hrm-system-tests
if (-not (Test-Path .venv)) { py -3.11 -m venv .venv }   # Windows launcher: plain "python" may open the Microsoft Store
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m playwright install chromium
if (-not (Test-Path .env)) { copy .env.example .env }
```

In `tests\hrm-system-tests\.env` set the three accounts. On a local database they can be any login you like;
the run creates them:

```
FLOW_ADMIN_USERNAME=     FLOW_ADMIN_PASSWORD=
FLOW_HR_USERNAME=        FLOW_HR_PASSWORD=
FLOW_EMPLOYEE_USERNAME=  FLOW_EMPLOYEE_PASSWORD=
```

## 2. Start the frontends (each in its own window, leave them running)

```powershell
# new frontend, in this repository
npm run dev -- -p 3001
# old frontend, in the TCL-HRM-SITE folder
npm run dev -- -p 3000
```

You do not need to start a backend: the test tool starts its own on port 8010.

## 3. Run the tests

In a new window, in `tests\hrm-system-tests`. The database is always on this PC; you are asked for your
local PostgreSQL password (or set `$env:FLOW_LOCAL_DB_PASSWORD` for the window).

```powershell
.venv\Scripts\python tools\local_stack.py -- tests --fe new
```

Use `--fe old` for the old frontend. Each run makes an empty database named `sqa_flow_*`, migrates it (a few
minutes), adds made-up accounts, runs the tests and drops the database. To build it only once:

```powershell
.venv\Scripts\python tools\local_stack.py --keep-db -- tests\flows --fe new     # prints the database name
.venv\Scripts\python tools\local_stack.py --db <name> --keep-db -- tests\modules --fe new
.venv\Scripts\python tools\local_stack.py --db <name> -- framework_tests        # drops it at the end
```

### With the ERP

The tool also creates `sqa_flow_*_erp`, starts the ERP on port 4010 and starts one background worker for HRM
and one for the ERP, which carry records between them. All of it is stopped and dropped afterwards.

| Command ends with | Runs |
|---|---|
| `-- tests` | everything |
| `-- -m erp` | only what needs the ERP |
| `--no-erp -- -m "not erp"` | everything else, faster to set up |
| `--repeat 3 -- -m smoke` | the critical checks three times, each on a new database |

A flow run on its own builds the company setup it needs first (`FLOW_AUTO_SETUP`), so it does not depend on an
earlier run. Logs are in `%TEMP%`: `hrm_local_stack_server.log`, `..._erp.log`, `..._worker.log`, `..._erp_worker.log`.

## 4. Read the result

`tests\full-test-result.md` lists the failures and `reports\` has one file per test file. The backend's log is
`%TEMP%\hrm_local_stack_server.log`.

## Good to know

| You see | Reason |
|---------|--------|
| Payroll and approval steps are Blocked | The run has no ERP (`--no-erp`, or `nexora-erp` was not found) |
| First visit to a page is slow or fails | The dev server is still compiling it: run again |
| `Port 8010 is in use` | An earlier run is still going, or add `--port 8011` |
| `password authentication failed` | Wrong local PostgreSQL password |

Stop a run with Ctrl+C once. Tests without a frontend or database: `.venv\Scripts\python -m pytest framework_tests`.
