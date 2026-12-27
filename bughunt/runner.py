"""Runs a challenge's tests and turns the events into a report."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

from .challenges import ROOT

TIMEOUT = 20


@dataclass
class Check:
    id: str
    title: str
    passed: bool
    message: str = ""
    where: str = ""


@dataclass
class Report:
    checks: list[Check] = field(default_factory=list)
    problem: str = ""  # set when the run itself broke, such as a timeout
    output: str = ""  # whatever the player printed

    @property
    def passed(self) -> int:
        return sum(check.passed for check in self.checks)

    @property
    def solved(self) -> bool:
        return bool(self.checks) and not self.problem and self.passed == len(self.checks)

    def as_dict(self) -> dict:
        return {
            "solved": self.solved,
            "passed": self.passed,
            "total": len(self.checks),
            "problem": self.problem,
            "checks": [vars(check) for check in self.checks],
        }


def read_events(file: Path) -> tuple[dict[str, Check], bool, str]:
    checks: dict[str, Check] = {}
    running, done = "", False
    text = file.read_text(encoding="utf-8") if file.exists() else ""
    for line in text.splitlines():
        try:
            row = json.loads(line)
        except ValueError:
            break  # a run that was cut off can leave half a line
        if row["event"] == "done":
            done = True
        elif row["event"] == "start":
            running = row["title"]
        else:
            running = ""
            before = checks.get(row["id"])
            if before and not before.passed:
                continue  # keep the first failure of a test with subtests
            checks[row["id"]] = Check(
                row["id"], row["title"], row["event"] == "pass", row.get("message", ""), row.get("where", "")
            )
    return checks, done, running


def run(folder: Path, timeout: float = TIMEOUT) -> Report:
    env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PYTHONIOENCODING": "utf-8", "PYTHONPATH": str(ROOT)}
    with tempfile.TemporaryDirectory() as temp:
        events = Path(temp) / "events.jsonl"
        problem, output = "", ""
        try:
            process = subprocess.run(
                [sys.executable, "-m", "bughunt.child", str(folder), str(events)],
                cwd=folder,
                env=env,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                timeout=timeout,
            )
            output = process.stdout.decode("utf-8", "replace")
        except subprocess.TimeoutExpired as error:
            output = (error.stdout or b"").decode("utf-8", "replace")
            problem = f"The tests were stopped after {timeout:g} seconds."
        checks, done, running = read_events(events)
    if problem and running:
        problem += f" The code never finished: '{running}'. Look for a loop that cannot end."
    elif not problem and not done:
        problem = "The tests ended early, before every check had run."
    elif not problem and not checks:
        problem = "No tests were found."
    return Report(list(checks.values()), problem, output.strip())
