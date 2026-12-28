# HRM unit tests

Fast tests of the backend's money, time and access rules. No database, no network, no browser:
about two seconds, 589 cases. They read `TCL-HRM-API` and never change it.

## Test plan

**Goal.** Catch a wrong pay, tax, loan, leave or permission result before it reaches staging.

**What is tested** (highest risk first):

| Id | Area | File |
|---|---|---|
| ENC | Leave encashment | `leave/test_leave_encashment.py` |
| ADV | Salary advance limit, loan adjustments, skipped arrears | `payroll/test_salary_advance.py` |
| ELIG | Who may take a loan | `payroll/test_loan_eligibility.py` |
| RULE | Which attendance rule applies, family of an old arrear | `payroll/test_rule_choice_and_arrears.py` |
| BON | Bonus amount and which salary counts | `payroll/test_bonus_and_salary_amount.py` |
| BANK | Bank advice amounts and words, mess split | `payroll/test_bank_advice_and_mess.py` |
| REP | Arrears, repayment schedule, affordability | `payroll/test_recovery_reports.py` |
| EDGE | Exact fits, caps, arrears order, punch pairing | `payroll/test_deduction_edges.py`, `attendance/test_pairing_and_edges.py` |
| APR | Appraisal salary and when it applies | `appraisal/test_salary_change.py` |
| OFF | Resignation and termination form limits | `offboarding/test_notice_and_amounts.py` |
| PAY | Salary earned from a month's attendance | `payroll/test_earned_pay.py` |
| DED | Absence, half day, late and unpaid leave deductions | `payroll/test_attendance_deductions.py` |
| WF | Who is paid first when the salary is not enough | `payroll/test_deduction_order.py` |
| TAX | Slab tax and bracket structure | `payroll/test_income_tax.py` |
| YEAR | Taxable months and the daily wage | `payroll/test_tax_year_and_daily_wage.py` |
| LOAN | Instalments, schedule, early settlement | `payroll/test_loan_calculator.py` |
| SET | Payroll settings request | `payroll/test_payroll_settings_api.py` |
| ATT | Punches to attendance day | `attendance/test_day_calculation.py` |
| SHIFT | Shift window, night and 24-hour shifts | `attendance/test_shift_window.py` |
| LEV | Leave policy and carry forward | `leave/test_leave_policy.py` |
| SEC | No self-granted permissions | `security/test_permission_escalation.py` |
| CODE | Generated company codes | `company/test_company_codes.py` |

**Design.** Boundary values, equivalence classes, decision tables, and invariants (money is never
created or lost; a schedule repays exactly the loan). The database is replaced by small stand-ins
only where a rule reads one.

**Source of expected results.** There is no written specification. Expected values come from the
rules written in the backend's own docstrings (which describe the fixes made to the old system)
and from plain arithmetic. A developer or product owner should confirm the ones that are a policy.

**Not covered here.** Database queries, serializers and endpoints (the developers' Django tests),
screens (`hrm-ui-functional`), full processes (`tests/flows`), PDF and Excel layout, notifications.

**How strong are they?** `tools/mutation_check.py` plants one mistake at a time in a copy of the backend and
counts how many a test notices. On 28 December 2026: about 82% of 918 (attendance 87%, deduction order 94%,
resignation, termination and appraisal schedule 100%). Weakest: deduction families 57%, appraisal form 56%.

```powershell
.venv-unit\Scripts\python tools\mutation_check.py            # everything, about 50 minutes
.venv-unit\Scripts\python tools\mutation_check.py waterfall  # one rule
```

**Entry and exit.** Run it before a change is merged (no pipeline is set up yet). The run fails on any failed test, or on a known
bug that starts passing (remove its `xfail` mark then).

## Known bugs (marked `xfail`, so the build stays green but they are listed every run)

| Id | Severity | Expected | Actual |
|---|---|---|---|
| BUG-01 | High | A company with no payroll settings gets an empty or "not found" answer | HTTP 500 |
| BUG-02 | High | Any company can save a location | The code is longer than 20 characters for an 8-digit company id |
| BUG-03 | Low | An interest-free loan has 0 interest | -0.01 or +0.03 (reducing balance) |
| BUG-04 | High | Tax ignores brackets that are switched off | Payroll tax uses them |
| BUG-05 | Medium (confirm the policy) | Only completed months count towards earned leave | 11 months and 1 day counts as 12 |

## Run

From `tests/hrm-system-tests`:

```powershell
# once
..\..\..\TCL-HRM-API\venv\Scripts\python -m venv .venv-unit
"$((Resolve-Path ..\..\..\TCL-HRM-API\venv\Lib\site-packages).Path)" | Out-File -Encoding ascii .venv-unit\Lib\site-packages\backend.pth
.venv-unit\Scripts\python -m pip install pytest==9.2.0 pytest-cov==7.1.0

# every time
.venv-unit\Scripts\python -m pytest -c tests\unit\pytest.ini --rootdir=tests\unit --confcutdir=tests\unit tests\unit
```

Set `HRM_API_DIR` if the backend is somewhere else.
