"""The ERP half of the local stack: approvals and payroll need it.

`local_stack.py` uses this to keep a second database on this machine, start the ERP on its
own port, and start the two background workers that carry records between HRM and ERP.
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

TOOLS = Path(__file__).resolve().parent


def erp_dir(repo_parent: Path) -> Path | None:
    path = Path(os.getenv("FLOW_ERP_DIR") or repo_parent / "nexora-erp")
    return path if (path / "manage.py").exists() else None


def venv_python(repo: Path) -> str:
    return str(repo / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python"))


def background(python: str, args: list, cwd: Path, env: dict, log_name: str) -> subprocess.Popen:
    log = Path(tempfile.gettempdir()) / log_name  # outside the repository
    return subprocess.Popen([python, "-m", *args], cwd=cwd, env=env, stdout=log.open("w"), stderr=subprocess.STDOUT)


class ErpStack:
    def __init__(self, repo: Path, database: str, port: int, hrm_env: dict, hrm_url: str):
        self.repo, self.port, self.url = repo, port, f"http://127.0.0.1:{port}"
        self.database = f"{database}_erp"
        self.python = venv_python(repo)
        self.env = {
            **hrm_env,
            "SQA_DB_NAME": self.database,
            "SQA_HRM_URL": hrm_url,
            "DJANGO_SETTINGS_MODULE": "erp_local_settings",
            "PYTHONPATH": os.pathsep.join([str(TOOLS), str(repo)]),
        }
        self.processes: list = []

    def django(self, *args: str) -> None:
        subprocess.run([self.python, "-m", "django", *args], cwd=self.repo, env=self.env, check=True)

    def script(self, code: str, *args: str) -> None:
        code = "import django; django.setup()\n" + code
        subprocess.run([self.python, "-c", code, *args], cwd=self.repo, env=self.env, check=True)

    def migrate(self) -> None:
        print("Migrating the local ERP database (a few minutes the first time)...", flush=True)
        self.django("migrate", "--noinput", "--verbosity=0")

    def start(self, port_is_busy) -> None:
        if port_is_busy(self.port):
            sys.exit(f"Port {self.port} is in use; pass --erp-port.")
        server = background(self.python, ["django", "runserver", f"127.0.0.1:{self.port}", "--noreload"],
                            self.repo, self.env, "hrm_local_stack_erp.log")
        self.processes.append(server)
        for _ in range(180):
            if server.poll() is not None:
                sys.exit(f"The ERP stopped while starting; see hrm_local_stack_erp.log in {tempfile.gettempdir()}.")
            if port_is_busy(self.port):
                break
            time.sleep(1)
        else:
            sys.exit("The ERP did not start.")
        self.processes.append(background(
            self.python, ["celery", "-A", "nexora_erp", "worker", "-P", "solo", "--purge",
                          "-Q", "true_test_erp_queue", "-l", "warning"],
            self.repo, self.env, "hrm_local_stack_erp_worker.log"))

    def stop(self) -> None:
        for process in reversed(self.processes):
            process.terminate()
            process.wait(timeout=30)
        self.processes = []
