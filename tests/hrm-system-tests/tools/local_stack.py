"""Run the system tests against a backend on this machine, so nothing shared is touched.

The database is always on THIS machine, whatever the backend's .env says, and the accounts are
made up: no real login or password is copied into it.

    python tools/local_stack.py -- tests/flows               # reuses the database `sqa_flow_local`
    python tools/local_stack.py --fresh -- tests/flows       # empties it first (a new month's payroll)
    python tools/local_stack.py --temporary -- -m smoke      # a new database, deleted afterwards (CI)
    python tools/local_stack.py --repeat 3 -- -m smoke       # three clean runs in a row

What it does: the first run creates a PostgreSQL database on this machine (FLOW_LOCAL_DB_NAME,
default `sqa_flow_local`), migrates it and adds a mock admin, HR and employee and the menu
permissions. Later runs reuse it and only apply new migrations. It then starts the backend on its
own port, runs pytest and stops the server. Your running servers and other databases are not touched.

Needs the backend checked out next to this repo (or FLOW_HRM_API_DIR) with its venv, and
PostgreSQL and Redis on this machine. When `nexora-erp` (or FLOW_ERP_DIR) is there too, an ERP with its
own database is started with it, so approval and payroll flows run; `--no-erp` leaves it out. Set
FLOW_LOCAL_DB_PASSWORD in .env, or it is asked for (user: FLOW_LOCAL_DB_USER, default postgres).
"""

from __future__ import annotations

import argparse
import getpass
import os
import re
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import urlparse

from dotenv import dotenv_values

TOOLS = Path(__file__).resolve().parent
SUITE = TOOLS.parent
SITE = SUITE.parent.parent
DB_NAME = re.compile(r"^sqa_flow_[0-9a-z_]+$")  # the only databases this script creates or drops
sys.path.insert(0, str(SUITE))
sys.path.insert(0, str(TOOLS))
# accounts of the local test database only; fixed, so the database can be reused
MOCK_ACCOUNTS = {
    "FLOW_ADMIN_USERNAME": "sqa_mock_admin", "FLOW_ADMIN_PASSWORD": "Mock!Admin-7a",  # gitleaks:allow (mock, local test database)
    "FLOW_HR_USERNAME": "SQAHQ00001", "FLOW_HR_PASSWORD": "Mock!Hr-User-7a",  # gitleaks:allow (mock, local test database)
}

from erp_stack import ErpStack, background, erp_dir  # noqa: E402

from core.api_client import BackendApiClient  # noqa: E402
from core.people import People, TestOrg  # noqa: E402

SEED = """
import os
from django.contrib.auth import get_user_model
User = get_user_model()
for role in ("ADMIN", "HR"):
    username, password = os.environ.get(f"FLOW_{role}_USERNAME"), os.environ.get(f"FLOW_{role}_PASSWORD")
    if username and password and not User.objects.filter(username=username).exists():
        User.objects.create_superuser(username=username, email=None, password=password)
"""

# succeeds when the HR login already has an employee record; --link gives it one
LINK_HR = """
import os, sys
from django.contrib.auth import get_user_model
from employee.models import EmployeeBasicInformation
username = os.environ["FLOW_HR_USERNAME"]
user = get_user_model().objects.get(username=username)
if "--link" in sys.argv:
    user.employee_profile = EmployeeBasicInformation.objects.get(employee_id=username)
    user.save()
sys.exit(0 if user.employee_profile else 3)
"""

DATABASE = """
import os, sys
from django.db import connection
name, action = os.environ["SQA_DB_NAME"], sys.argv[-1]
with connection._nodb_cursor() as cursor:
    if action == "exists":
        cursor.execute("SELECT 1 FROM pg_database WHERE datname = %s", [name])
        sys.exit(0 if cursor.fetchone() else 3)
    if action == "create":
        cursor.execute(f'CREATE DATABASE "{name}"')
    else:
        cursor.execute("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = %s", [name])
        cursor.execute(f'DROP DATABASE IF EXISTS "{name}"')
"""


def backend_dir() -> Path:
    path = Path(os.getenv("FLOW_HRM_API_DIR") or SITE.parent / "TCL-HRM-API")
    if not (path / "manage.py").exists():
        sys.exit(f"Backend not found at {path}. Set FLOW_HRM_API_DIR.")
    return path


def port_is_busy(port: int) -> bool:
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


def local_url(env: dict, key: str, port: int) -> str:
    """The frontend address from .env when it is on this machine, else the usual port."""
    url = env.get(key, "")
    return url if urlparse(url).hostname in ("localhost", "127.0.0.1") else f"http://localhost:{port}"


class Stack:
    def __init__(self, database: str, port: int):
        if not DB_NAME.match(database):
            sys.exit("The database name must start with sqa_flow_.")
        self.api, self.port, self.server, self.worker = backend_dir(), port, None, None
        venv = self.api / "venv"
        self.python = str(venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python"))
        self.env = {
            **{k: v for k, v in dotenv_values(SUITE / ".env").items() if v},
            **os.environ,  # a variable set in the shell wins over .env
            "SQA_DB_NAME": database,
            "DJANGO_SETTINGS_MODULE": "local_settings",
            "PROJECT_ENVIRONMENT": "true_test",
            "PYTHONPATH": os.pathsep.join([str(TOOLS), str(self.api)]),
            "PYTHONDONTWRITEBYTECODE": "1",
            "PYTHONIOENCODING": "utf-8",
            **MOCK_ACCOUNTS,
        }
        password = self.env.get("FLOW_LOCAL_DB_PASSWORD") or getpass.getpass("Local PostgreSQL password: ")
        self.env.update({  # never the server in the backend's .env
            "TRUE_TEST_DATABASE_HOST": "127.0.0.1",
            "TRUE_TEST_DATABASE_PORT": self.env.get("FLOW_LOCAL_DB_PORT") or "5432",
            "TRUE_TEST_DATABASE_USER": self.env.get("FLOW_LOCAL_DB_USER") or "postgres",
            "TRUE_TEST_DATABASE_PASSWORD": password,
            "TRUE_TEST_DATABASE_NAME": database,
        })

    def django(self, *args: str) -> None:
        subprocess.run([self.python, "-m", "django", *args], cwd=self.api, env=self.env, check=True)

    def script(self, code: str, *args: str) -> None:
        code = "import django; django.setup()\n" + code
        subprocess.run([self.python, "-c", code, *args], cwd=self.api, env=self.env, check=True)

    def migrate(self) -> None:
        print("Migrating the local database (a few minutes the first time)...", flush=True)
        self.django("migrate", "--noinput", "--verbosity=0")

    def seed(self) -> None:
        if not (self.env.get("FLOW_ADMIN_USERNAME") and self.env.get("FLOW_ADMIN_PASSWORD")):
            sys.exit("Set FLOW_ADMIN_USERNAME and FLOW_ADMIN_PASSWORD in tests/hrm-system-tests/.env.")
        self.script(SEED)
        # The menu is what defines the permission features; it is exported from the frontend.
        subprocess.run("npm run --silent export:menu", cwd=SITE, shell=True, check=True)
        self.django("sync_menu_features", f"--file={SITE / 'menu-features.json'}", "--apply")
        self.django("sync_permissions", "--apply")
        self.django("seed_default_permissions", "--apply")

    def start(self) -> None:
        if port_is_busy(self.port):
            sys.exit(f"Port {self.port} is in use; pass --port.")
        log = Path(tempfile.gettempdir()) / "hrm_local_stack_server.log"  # outside the repository
        self.server = subprocess.Popen(
            [self.python, "-m", "django", "runserver", f"127.0.0.1:{self.port}", "--noreload"],
            cwd=self.api, env=self.env, stdout=log.open("w"), stderr=subprocess.STDOUT)
        for _ in range(180):
            if self.server.poll() is not None:
                sys.exit(f"The backend stopped while starting; see {log}.")
            if port_is_busy(self.port):
                return
            time.sleep(1)
        sys.exit(f"The backend did not start; see {log}.")

    def start_worker(self) -> None:
        """Carries HRM's records to the ERP."""
        self.worker = background(
            self.python, ["celery", "-A", "tcl_hrm_api", "worker", "-P", "solo", "--purge",
                          "-Q", "true_test_hrm_queue", "-l", "warning"],
            self.api, self.env, "hrm_local_stack_worker.log")

    def employ_hr(self) -> None:
        """A real HR user works for a company; screens and APIs take the company from that record."""
        command = [self.python, "-c", "import django; django.setup()\n" + LINK_HR]
        if subprocess.run(command, cwd=self.api, env=self.env).returncode == 0:
            return
        admin = BackendApiClient(f"http://127.0.0.1:{self.port}", timeout=120)
        login = admin.stay_signed_in(self.env["FLOW_ADMIN_USERNAME"], self.env["FLOW_ADMIN_PASSWORD"])
        assert login.status_code == 200, f"The admin cannot sign in: HTTP {login.status_code}"
        username = self.env["FLOW_HR_USERNAME"]
        own = TestOrg(admin, username, name="SQA HR Company", prefix="SQAHQ")  # not the company tests write to
        People(admin, own).create("hr", employee_id=username)
        subprocess.run([*command, "--link"], cwd=self.api, env=self.env, check=True)

    def employee(self) -> None:
        """A made-up ordinary employee, for the check of an existing employee account."""
        admin = BackendApiClient(f"http://127.0.0.1:{self.port}", timeout=120)
        login = admin.stay_signed_in(self.env["FLOW_ADMIN_USERNAME"], self.env["FLOW_ADMIN_PASSWORD"])
        assert login.status_code == 200, f"The admin cannot sign in: HTTP {login.status_code}"
        own = TestOrg(admin, self.env["FLOW_HR_USERNAME"], name="SQA HR Company", prefix="SQAHQ")
        person = People(admin, own).hire("employee")
        self.env.update(FLOW_EMPLOYEE_USERNAME=person.employee_id, FLOW_EMPLOYEE_PASSWORD=person.password)

    def stop(self) -> None:
        if self.worker is not None:
            self.worker.terminate()
            self.worker.wait(timeout=30)
        if self.server is not None:
            self.server.terminate()
            self.server.wait(timeout=30)

    def exists(self) -> bool:
        code = "import django; django.setup()\n" + DATABASE
        found = subprocess.run([self.python, "-c", code, "exists"], cwd=self.api, env=self.env).returncode
        if found not in (0, 3):
            sys.exit("Cannot reach PostgreSQL on this machine; check the password and that it is running.")
        return found == 0

    def drop(self) -> None:
        self.script(DATABASE, "drop")


def preflight(options, env: dict) -> None:
    """What is missing is said now, not after the databases are built."""
    problems = []
    if not port_is_busy(6379):
        problems.append("Redis is not running on port 6379.")
    if not port_is_busy(int(env.get("TRUE_TEST_DATABASE_PORT", "5432"))):
        problems.append("PostgreSQL is not running on this machine.")
    for port, option in ((options.port, "--port"), (options.erp_port, "--erp-port")):
        if port_is_busy(port):
            problems.append(f"Port {port} is in use (an earlier run?); pass {option}.")
    args = [a.replace("\\", "/") for a in options.pytest_args]
    paths = [a for a in args if a.startswith(("tests", "framework_tests"))]
    api_only = bool(paths) and all(a.startswith(("tests/api", "framework_tests")) for a in paths)
    old = "old" in args
    key, port = ("FLOW_FE_OLD_URL", 3000) if old else ("FLOW_FE_NEW_URL", 3001)
    url = urlparse(local_url(env, key, port))
    if not api_only and not port_is_busy(url.port or port):
        problems.append(f"The {'old' if old else 'new'} frontend is not running on port {url.port or port}. Start it first:\n"
                        f"    $env:NEXT_PUBLIC_BACKEND_API_URL='http://127.0.0.1:8000'; npm run dev -- -p {url.port or port}")
    if problems:
        sys.exit("Cannot start:\n  " + "\n  ".join(problems))


def prepare(stack: Stack, erp: ErpStack | None, fresh: bool) -> None:
    """Creates what is missing and brings what exists up to date. A half-built database is removed."""
    databases = [stack] + ([erp] if erp else [])
    if fresh:
        for part in databases:
            part.script(DATABASE, "drop")
    created = []
    try:
        for part in databases:
            exists = stack.exists() if part is stack else erp_exists(stack, erp)
            if not exists:
                part.script(DATABASE, "create")
                created.append(part)
            part.migrate()
            if part is stack:
                stack.seed()
    except BaseException:
        for part in created:
            part.script(DATABASE, "drop")
        raise


def erp_exists(stack: Stack, erp: ErpStack) -> bool:
    name = stack.env["SQA_DB_NAME"]
    stack.env["SQA_DB_NAME"] = erp.database
    try:
        return stack.exists()
    finally:
        stack.env["SQA_DB_NAME"] = name


def run_once(options) -> int:
    if options.temporary:
        database = f"sqa_flow_{secrets.token_hex(3)}"
    else:
        database = (options.db or os.getenv("FLOW_LOCAL_DB_NAME")
                    or dotenv_values(SUITE / ".env").get("FLOW_LOCAL_DB_NAME") or "sqa_flow_local")
    stack = Stack(database, options.port)
    name = stack.env["SQA_DB_NAME"]
    url = f"http://127.0.0.1:{options.port}"
    repo = None if options.no_erp else erp_dir(SITE.parent)
    erp = ErpStack(repo, name, options.erp_port, stack.env, url) if repo else None
    if erp:
        stack.env["SQA_ERP_WEBHOOK_URL"] = f"{erp.url}/api/sync_consumer/webhook/"
    preflight(options, stack.env)
    prepared = False
    try:
        prepare(stack, erp, options.fresh or stack.env.get("FLOW_LOCAL_DB_FRESH") == "1")
        prepared = True
        stack.start()
        if erp:  # workers first: what is created from here on has to reach the ERP
            erp.start(port_is_busy)
            stack.start_worker()
        stack.employ_hr()
        stack.employee()
        accounts = {k: v for k, v in stack.env.items() if k in MOCK_ACCOUNTS or k.startswith("FLOW_EMPLOYEE_")}
        env = {**os.environ, **accounts, "E2E_TARGET": "", "FLOW_BACKEND_URL": url,
               "FLOW_ERP_URL": erp.url if erp else "",
               # a flow run on its own builds the company setup it needs on the empty database
               "FLOW_AUTO_SETUP": "1",
               "FLOW_USE_LOCAL_DB": "0",  # this is the local run
               # frontends already running call port 8000; the browser tests send those calls here
               "FLOW_REDIRECT_API": "http://127.0.0.1:8000,http://localhost:8000",
               "FLOW_FRONTEND_URL": local_url(stack.env, "FLOW_FRONTEND_URL", 3001),
               "FLOW_FE_OLD_URL": local_url(stack.env, "FLOW_FE_OLD_URL", 3000),
               "FLOW_FE_NEW_URL": local_url(stack.env, "FLOW_FE_NEW_URL", 3001)}
        print(f"Local backend on {url} (database {name}), ERP: {erp.url if erp else 'none'}", flush=True)
        return subprocess.run([sys.executable, "-m", "pytest", *options.pytest_args], cwd=SUITE, env=env).returncode
    finally:
        if erp:
            erp.stop()
        stack.stop()
        if prepared and options.temporary:
            stack.drop()
            if erp:
                erp.script(DATABASE, "drop")
            print(f"Database {name} dropped.")
        elif prepared:
            print(f"Database {name} kept for the next run; --fresh empties it.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int, default=8010)
    parser.add_argument("--erp-port", type=int, default=4010)
    parser.add_argument("--no-erp", action="store_true", help="HRM only: approval steps are reported as Blocked")
    parser.add_argument("--repeat", type=int, default=1, help="run this many times, each on a new database")
    parser.add_argument("--db", help="use this database (sqa_flow_*) instead of the usual one")
    parser.add_argument("--fresh", action="store_true", help="empty the database before the run")
    parser.add_argument("--temporary", action="store_true", help="a new database, deleted after the run")
    parser.add_argument("pytest_args", nargs="*", help="arguments for pytest, after --")
    options = parser.parse_args()
    if options.repeat > 1:
        if options.db:
            parser.error("--repeat uses a new database each time; leave out --db.")
        options.temporary = True
    for number in range(1, options.repeat + 1):
        code = run_once(options)
        if options.repeat > 1:
            print(f"Run {number} of {options.repeat}: {'clean' if code == 0 else 'FAILED'}", flush=True)
        if code != 0:
            return code
    return 0


if __name__ == "__main__":
    sys.exit(main())
