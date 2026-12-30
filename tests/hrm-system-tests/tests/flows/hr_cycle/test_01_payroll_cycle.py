"""
One month's payroll, end to end:

  attendance -> overtime, bonus, allowance, deduction -> payroll run -> calculate -> finalize
  -> signatory layers approve -> a leaver's salary is held for clearance -> disburse -> release
  -> bank advice -> the employee's payslip

A paid run cannot be undone, so there is ONE run a month ("SQA Kept Run <month>"). Each step looks at
the run first: once this month's run is past a step, the step only checks what was done.
"""

from __future__ import annotations

import re
from datetime import date
from decimal import Decimal

import pytest

from core.employee_data import SECTIONS
from core.payroll_books import PayrollBooks
from core.people import ok
from core.waits import wait_for_idle_ui

from ..self_service import sign
from ..self_service.conftest import step
from ..self_service.flow import PAY, lookup, rows

MONTH = f"{date.today():%B %Y}"
RUN = f"SQA Kept Run {MONTH}"
PERIOD = f"SQA {MONTH}"
BONUS_TYPE, ALLOWANCE, DEDUCTION = "SQA Festival Bonus", "SQA House Rent", "SQA Provident Fund"
OVERTIME = "SQA Overtime"
AMOUNTS = {"bonus": "1500", "allowance": "1200", "deduction": "300", "hours": "4", "rate": "200"}
ORDER = ["DRAFT", "CALCULATED", "FINALIZED", "APPROVED", "PAID"]
RUNS = f"{PAY}/payroll-runs"
ATT = "/api/service_attendance"  # the Overtime screen's API (same records the payroll pays)


def _case(n: int, title: str, route: str = "payroll/payroll-run-management", endpoint: str = ""):
    return step(f"CYC-PAY-{n:02d}", title, module="Payroll cycle", route=f"/{route}", endpoint=endpoint)


class Month:
    """What the steps of this month's run share."""

    def __init__(self, api, company: int):
        self.api, self.company = api, company
        self.run_id = None
        self.employee = None          # the kept employee
        self.leaver = None

    def listed(self, url: str, what: str, **params):
        return rows(ok(self.api.get(url, params={"company_id": self.company, "page_size": 100, **params}), what))

    def run(self):
        return ok(self.api.get(f"{RUNS}/{self.run_id}/detail/"), "The payroll run")

    def status(self) -> str:
        return self.run()["status"]

    def past(self, status: str) -> bool:
        return ORDER.index(self.status()) >= ORDER.index(status)

    def record(self, employee_id: str):
        found = self.listed(f"{PAY}/payroll-records/fetch-all/", "Payroll records", payroll_run_id=self.run_id)
        row = next((r for r in found if employee_id in str(r.get("employee_id_display") or r.get("employee_id")
                                                             or r.get("employee"))), None)
        assert row, f"{employee_id} has no record in the run: {str(found)[:300]}"
        return ok(self.api.get(f"{PAY}/payroll-records/{row['id']}/fetch-payroll-record/"), "Payroll record")


@pytest.fixture(scope="class")
def month(org, hr_api, approvals, frontend) -> Month:  # `frontend`: keeps the steps in written order
    PayrollBooks(approvals.erp, org, approvals.company).ensure()
    return Month(hr_api, org.company["id"])


@pytest.mark.self_service
class TestPayrollCycle:
    @_case(1, "The test company has its accounting, and this month's run for the kept employee",
           endpoint=f"POST {RUNS}/create/")
    def test_01_month_is_ready(self, month, org, people, credentials, approvals):
        kept = people.kept(credentials[1])
        month.employee = kept
        structure = lookup(month.api, f"{PAY}/salary-structures/fetch-all/", "SQA Operator Structure",
                           company_id=month.company)
        assigned = month.api.post(f"{PAY}/employee-salary-structures/create/", json_body={
            "employee": kept.employee_id, "salary_structure": structure["id"], "salary_amount": "25000",
            "effective_from": "2026-01-01", "company": month.company})
        assert assigned.status_code in (200, 201, 400), assigned.text[:300]  # 400: assigned by an earlier run
        period = lookup(month.api, f"{PAY}/pay-periods/fetch/", PERIOD, company_id=month.company)
        run = next((r for r in month.listed(f"{RUNS}/fetch/", "Payroll runs") if r["run_name"] == RUN), None)
        if run is None:
            run = ok(month.api.post(f"{RUNS}/create/", json_body={
                "company": month.company, "location": [org.location["id"]], "pay_period": period["id"],
                "run_name": RUN, "employees": [kept.record.get("id") or kept.employee_id]}), "Create the run")
            run = run.get("data", run)
        month.run_id, month.period = run["id"], period

    @_case(2, "Overtime: HR keeps an overtime type and records hours, which are approved", "attendance/overtime",
           f"POST {PAY}/overtime-records/create/")
    def test_02_overtime(self, month, screens, hr):
        desk = screens.signed_in(hr, "hr")

        def types():
            return month.listed(f"{ATT}/overtime-type/fetch-all/", "Overtime types")

        if not any(t["overtime_name"] == OVERTIME for t in types()):
            desk.open("attendance/overtime", "Overtime")
            form = desk.form("Add Overtime Type")
            form.get_by_placeholder("E.G. Regular Overtime").fill(OVERTIME)
            desk.save(form, "Create", "overtime-type")
        kind = next(t for t in types() if t["overtime_name"] == OVERTIME)

        def mine():
            found = month.listed(f"{ATT}/overtime-record/fetch-all/", "Overtime records")
            return [r for r in found if r["overtime_type_name"] == kind["overtime_name"] and r["employee_id_display"] == month.employee.employee_id
                    and r["overtime_date"].startswith(f"{date.today():%Y-%m}")]

        if not mine() and not month.past("FINALIZED"):
            ok(month.api.post(f"{ATT}/overtime-record/create/", json_body={
                "employee": month.employee.employee_id, "overtime_type": kind["id"], "pay_period": month.period["id"],
                "overtime_date": date.today().replace(day=1).isoformat(), "hours_worked": AMOUNTS["hours"],
                "hourly_rate": AMOUNTS["rate"], "total_amount": "800"}), "Overtime record")
        record = mine()[0]
        if record["status"] == "PENDING":
            ok(month.api.patch(f"{ATT}/overtime-record/{record['id']}/approve/", json_body={"status": "APPROVED"}),
               "Approve overtime")
        assert mine()[0]["status"] in ("APPROVED", "PAID")

    @_case(3, "Bonus: HR creates a bonus record on screen, and it is approved", "salary/bonus-records",
           f"POST {PAY}/bonus-records/create/")
    def test_03_bonus(self, month, screens, hr):
        desk = screens.signed_in(hr, "hr")

        def mine():
            found = month.listed(f"{PAY}/bonus-records/fetch-all/", "Bonus records")
            return [r for r in found if month.employee.employee_id in str(r)
                    and str(r.get("bonus_date", "")).startswith(f"{date.today():%Y-%m}")]

        if not mine() and not month.past("FINALIZED"):
            desk.open("salary/bonus-records", "Bonus Records")
            form = desk.form("Create Bonus Record")
            desk.choose(form, "Employee", month.employee.employee_id)
            desk.choose(form, "Bonus Type", BONUS_TYPE)
            desk.choose(form, "Pay Period", PERIOD)
            desk.fill(form, "Awarded Bonus Amount", AMOUNTS["bonus"])
            desk.save(form, "Create Record", "bonus-records")
        record = mine()[0]
        if record["status"] == "PENDING":
            ok(month.api.post(f"{PAY}/bonus-records/{record['id']}/approve/", json_body={}), "Approve the bonus")
        assert mine()[0]["status"] in ("APPROVED", "PAID")

    @_case(4, "Allowance and deduction: HR assigns one of each on screen", "employees/employee-allowances",
           f"POST {PAY}/employee-allowances/create/")
    def test_04_allowance_and_deduction(self, month, screens, hr):
        desk = screens.signed_in(hr, "hr")
        company = desk.org.company["company_name"] if "company_name" in desk.org.company else desk.org.company["name"]
        for route, heading, opener, type_label, type_name, button, api, amount in (
                ("employees/employee-allowances", "Employee Benefits", "Create Employee Benefit",
                 "Benefit / Allowance Type", ALLOWANCE, "Create Benefit", "employee-allowances", AMOUNTS["allowance"]),
                ("employees/employee-deductions", "Employee Deductions", "Create Employee Deduction",
                 "Deduction Type", DEDUCTION, "Assign Deduction", "employee-deductions", AMOUNTS["deduction"])):
            def mine(api=api, type_name=type_name):
                found = month.listed(f"{PAY}/{api}/fetch-all/", api)
                return [r for r in found if month.employee.employee_id in str(r) and type_name in str(r)]

            if not mine():
                desk.open(route, heading)
                form = desk.form(opener)
                desk.choose(form, "Company", company)
                wait_for_idle_ui(desk.page)
                desk.choose(form, "Employee", month.employee.employee_id)
                desk.choose(form, type_label, type_name)
                desk.fill(form, "Amount", amount)
                desk.pick_date(form, "Effective From", date.today().replace(day=1))
                desk.save(form, button, api)
            assert mine(), f"{type_name} was not assigned."

    @_case(5, "A second employee, who is about to leave, joins the run", endpoint=f"POST {RUNS}/<id>/add-employees/")
    def test_05_leaver_joins(self, month, org, people, approvals):
        others = [e for e in month.run().get("employees", []) if str(e) != month.employee.employee_id]
        if others:
            month.leaver_id = str(others[0])
            return
        if month.past("FINALIZED"):
            pytest.skip("This month's run was finalized without a leaver.")
        person = people.hire("employee")
        people.forget(person.employee_id)  # a paid employee cannot be deleted
        structure = lookup(month.api, f"{PAY}/salary-structures/fetch-all/", "SQA Operator Structure",
                           company_id=month.company)
        ok(month.api.post(f"{PAY}/employee-salary-structures/create/", json_body={
            "employee": person.employee_id, "salary_structure": structure["id"], "salary_amount": "20000",
            "effective_from": "2026-01-01", "company": month.company}), "Assign a salary")
        ok(month.api.post(f"{RUNS}/{month.run_id}/add-employees/", json_body={
            "employee_ids": [person.record.get("id") or person.employee_id]}), "Add the leaver to the run")
        month.leaver, month.leaver_id = person, person.employee_id

    @_case(6, "HR calculates the run; overtime, bonus, allowance and deduction are on the record",
           endpoint=f"POST {RUNS}/<id>/calculate/")
    def test_06_calculate(self, month, screens, hr, org, approvals):
        desk = screens.signed_in(hr, "hr")
        if not month.past("FINALIZED"):
            PayrollBooks(approvals.erp, org, approvals.company).assign_cost_center()
            desk.app.open(f"/payroll/payroll-run-management/{month.run_id}?company={month.company}")
            wait_for_idle_ui(desk.page)
            button = desk.button(re.compile(r"^\s*(Recalculate|Calculate)( Payroll)?\s*$"))
            with desk.page.expect_response(lambda r: f"/{month.run_id}/calculate/" in r.url, timeout=90000) as answer:
                button.click()
                desk.button("Run Calculation", desk.page.locator(".modal.show").last).click()
            assert answer.value.ok, f"Calculate: {answer.value.status} {answer.value.text()[:400]}"
            sign.wait_for(month.run, "status", "CALCULATED", timeout=120)
        record = str(month.record(month.employee.employee_id))
        for what in (ALLOWANCE, DEDUCTION, OVERTIME, BONUS_TYPE):
            assert what in record, f"{what} is not on the payroll record: {record[:600]}"
        run = month.run()
        net = Decimal(run["total_gross_pay"]) - Decimal(run["total_deductions"])
        assert net == Decimal(run["total_net_pay"]), f"gross - deductions is {net}, net says {run['total_net_pay']}"

    @_case(7, "HR finalizes the run; it waits for the signatories", endpoint=f"POST {RUNS}/<id>/finalize/")
    def test_07_finalize(self, month, screens, hr, approvals, people, layer1, layer2):
        for signatory in (layer1, layer2):
            people.grant(signatory.employee_id, ("payroll-run-management",), ("view", "approve", "reject", "override"))
        if month.past("FINALIZED"):
            return

        def send():
            return month.api.post(f"{RUNS}/{month.run_id}/finalize/", json_body={})

        if not approvals.knows("payroll_run"):
            send()  # refused: there is no engine yet, and this is how the ERP learns the type
        approvals.route("payroll_run", layer1, layer2)
        desk = screens.signed_in(hr, "hr")
        desk.app.open(f"/payroll/payroll-run-management/{month.run_id}?company={month.company}")
        wait_for_idle_ui(desk.page)
        sign.save_confirmed(desk, desk.page.locator("body"), "Finalize", f"/{month.run_id}/finalize/")
        sign.wait_for(month.run, "status", "FINALIZED", timeout=90)

    @_case(8, "Layer 1 approves; the run is still waiting", endpoint="POST /api/signatory/<id>/approve/")
    def test_08_layer1_approves(self, month, screens, layer1):
        if month.past("APPROVED"):
            return
        desk = screens.signed_in(layer1, "layer1")
        desk.app.open(f"/payroll/payroll-run-management/{month.run_id}?company={month.company}")
        wait_for_idle_ui(desk.page)
        if "Approve" in sign.offered(desk):
            sign.decide(desk, "Approve", "SQA cycle: checked")
        assert month.status() == "FINALIZED", f"One layer of two approved, yet the run is {month.status()}."

    @_case(9, "Layer 2 approves; the run is approved", endpoint="POST /api/signatory/<id>/approve/")
    def test_09_layer2_approves(self, month, screens, layer2):
        if month.past("APPROVED"):
            return
        desk = screens.signed_in(layer2, "layer2")
        desk.app.open(f"/payroll/payroll-run-management/{month.run_id}?company={month.company}")
        wait_for_idle_ui(desk.page)
        sign.decide(desk, "Approve", "SQA cycle: approved")
        sign.wait_for(month.run, "status", "APPROVED", timeout=120)

    @_case(15, "Early payout: the employee asks for this run's salary early; rejected once, then approved",
           "salary/my-early-payouts", f"POST {PAY}/my-payroll-payment-collection/create/")
    @pytest.mark.nonblocking  # the month is paid whether or not this request works
    def test_09b_early_payout(self, month, screens, approvals, people, layer1, layer2):
        staff = month.employee
        own = f"{PAY}/my-payroll-payment-collection"
        if month.past("PAID"):  # a paid run takes no new request: check the one made while it was open
            made = rows(ok(staff.api.get(f"{own}/fetch-all/", params={"page_size": 100}), "My early payouts"))
            assert any(str(r.get("status")).upper() in ("APPROVED", "PAID") for r in made), \
                f"The month is paid and holds no approved early payout: {str(made)[:300]}"
            return
        people.grant(staff.employee_id, ("my-payroll-payment-collection",), ("view", "create", "update", "submit"))
        desk = screens.signed_in(staff, "employee")

        def read(pk):
            return ok(staff.api.get(f"{own}/{pk}/fetch/"), "The early payout request")

        def file(check=True):
            desk.open("salary/my-early-payouts", "My Early Payout")
            form = desk.form(re.compile(r"^\s*(Create|Request|New) Early Payout( Request)?\s*$", re.I))
            desk.choose(form, "Payroll Run (With Approved Balance)", RUN)
            desk.fill(form, "Reason for Early Payout", "SQA cycle: needed early")
            pk = desk.save(form, "Submit Request", "my-payroll-payment-collection/create")["id"]
            desk.app.open(f"/salary/my-early-payouts/{pk}?company={month.company}")
            wait_for_idle_ui(desk.page)
            resp = sign.submit(desk, f"{pk}/submit", check=check)
            return pk, resp

        def decide(person, who, pk, decision):
            signer = screens.signed_in(person, who)
            signer.app.open(f"/salary/employee-early-payouts/{pk}?company={month.company}")
            wait_for_idle_ui(signer.page)
            sign.decide(signer, decision, f"SQA cycle: {decision.lower()}")

        if not approvals.knows("payroll_payment_collection"):  # only ever on a fresh backend
            pk, resp = file(check=False)
            assert resp.status == 400 and "engine" in resp.text(), f"HTTP {resp.status} {resp.text()[:300]}"
            staff.api.delete(f"{own}/{pk}/delete/")
        approvals.route("payroll_payment_collection", layer1, layer2)

        first, _ = file()
        sign.wait_for(lambda: read(first), "status", "PENDING")
        decide(layer1, "layer1", first, "Reject")
        sign.wait_for(lambda: read(first), "status", "REJECTED")
        second, _ = file()
        sign.wait_for(lambda: read(second), "status", "PENDING")
        decide(layer1, "layer1", second, "Approve")
        assert str(read(second)["status"]).upper() == "PENDING", "One layer of two approved the whole request."
        decide(layer2, "layer2", second, "Approve")
        sign.wait_for(lambda: read(second), "status", "APPROVED")

    @_case(10, "The leaver's salary is held for clearance", "payroll/payroll-disbursement",
           f"POST {PAY}/payroll/disbursement/<id>/hold/")
    def test_10_hold_for_clearance(self, month):
        if month.past("PAID") or not getattr(month, "leaver_id", None):
            pytest.skip("This month's run is already paid, or has no leaver.")
        holds = self._holds(month)
        if not holds:
            ok(month.api.post(f"{PAY}/payroll/disbursement/{month.run_id}/hold/", json_body={
                "employee_ids": [month.leaver_id], "category": "CLEARANCE_PENDING",
                "reason": "SQA cycle: clearance after resignation"}), "Hold the salary")
        assert self._holds(month), "The salary hold is not listed."

    def _holds(self, month):
        body = ok(month.api.get(f"{PAY}/payroll/disbursement/holds/", params={
            "company_id": month.company, "payroll_run_id": month.run_id}), "Salary holds")
        return [h for h in rows(body) if str(h.get("status", "ACTIVE")).upper() == "ACTIVE"
                and month.leaver_id in str(h)]

    @_case(11, "HR raises the bank advice before paying", "payroll/bank-advice", f"POST {PAY}/payroll/bank-advice/generate/")
    def test_11_bank_advice(self, month):
        bank = SECTIONS["bank"]
        month.api.post(bank.url("create"), json_body=bank.body(month.employee.employee_id))  # once; then refused

        def listed():
            found = month.listed(f"{PAY}/payroll/bank-advice/", "Bank advices")
            return [a for a in found if str(month.run_id) in str(a.get("payroll_run") or a.get("payroll_run_id"))]

        if not listed() and month.past("PAID"):
            pytest.skip("This month's run is already paid; an advice is raised before payment (next month's run).")
        if not listed():
            ok(month.api.post(f"{PAY}/payroll/bank-advice/generate/", json_body={
                "payroll_run_id": month.run_id, "company_id": month.company,
                "employee_ids": [month.employee.employee_id], "bank_name": "SQA Bank", "bank_short": "SQA"}),
               "Raise the bank advice")
        assert listed(), "No bank advice is listed for the run."

    @_case(12, "HR pays the run in cash; the held salary is not paid", "payroll/payroll-disbursement",
           f"POST {PAY}/payroll/disbursement/<id>/disburse/")
    def test_12_disburse(self, month):
        def paid_to(eid):
            people = ok(month.api.get(f"{RUNS}/payroll-employees/", params={
                "payroll_run_id": month.run_id, "company_id": month.company}), "Who is paid")
            return bool(people[eid]["is_paid"])
        if not paid_to(month.employee.employee_id):
            ids = [month.employee.employee_id] + ([month.leaver_id] if getattr(month, "leaver_id", None) else [])
            answer = month.api.post(f"{PAY}/payroll/disbursement/{month.run_id}/disburse/", json_body={
                "employee_ids": ids, "payment_date": date.today().isoformat(), "send_emails": False,
                "disbursement": {"method": "CASH"}})
            assert answer.status_code in (200, 201, 400), f"Disburse: {answer.status_code} {answer.text[:400]}"
            if answer.status_code == 400:  # refused for the held salary: pay the rest
                ok(month.api.post(f"{PAY}/payroll/disbursement/{month.run_id}/disburse/", json_body={
                    "employee_ids": [month.employee.employee_id], "payment_date": date.today().isoformat(),
                    "send_emails": False, "disbursement": {"method": "CASH"}}), "Pay the kept employee")
        assert paid_to(month.employee.employee_id), "The kept employee was not paid."
        if getattr(month, "leaver_id", None) and self._holds(month):
            assert not paid_to(month.leaver_id), "A held salary was paid."

    @_case(13, "HR releases the hold with a note and pays the leaver; the run is paid",
           "payroll/payroll-disbursement", f"POST {PAY}/payroll/disbursement/holds/release/")
    def test_13_release_and_pay(self, month):
        if not getattr(month, "leaver_id", None):
            pytest.skip("This month's run has no leaver.")
        holds = self._holds(month)
        if holds:
            ok(month.api.post(f"{PAY}/payroll/disbursement/holds/release/", json_body={
                "hold_ids": [h["id"] for h in holds], "note": "SQA cycle: clearance done"}), "Release the hold")
        if not month.past("PAID"):
            ok(month.api.post(f"{PAY}/payroll/disbursement/{month.run_id}/disburse/", json_body={
                "employee_ids": [month.leaver_id], "payment_date": date.today().isoformat(),
                "send_emails": False, "disbursement": {"method": "CASH"}}), "Pay the leaver")
        sign.wait_for(month.run, "status", "PAID", timeout=90)

    @_case(14, "The employee opens the payslip", "payroll", f"GET {RUNS}/export-my-payroll-doc/")
    def test_14_payslip(self, month):
        answer = month.employee.api.get(f"{RUNS}/export-my-payroll-doc/", params={"payroll_run_id": month.run_id})
        assert answer.status_code == 200, f"Payslip: {answer.status_code} {answer.text[:300]}"
        assert answer.content[:4] == b"%PDF", "The payslip is not a PDF."
