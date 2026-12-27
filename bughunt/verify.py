"""Proves every challenge is fair: the broken app fails, and the solution passes."""

from __future__ import annotations

import shutil
import tempfile
from pathlib import Path

from .challenges import Challenge, files_in, is_untouched
from .runner import Report, run


def run_with(challenge: Challenge, solved: bool) -> Report:
    """Tests a clean copy, so the player's own edits are never touched or counted."""
    with tempfile.TemporaryDirectory() as temp:
        copy = Path(temp).resolve() / challenge.slug
        copy.mkdir()
        shutil.copytree(challenge.broken, copy / "app")
        shutil.copytree(challenge.path / "tests", copy / "tests")
        if solved:
            shutil.copytree(challenge.solution / "app", copy / "app", dirs_exist_ok=True)
        return run(copy)


def problems_with(challenge: Challenge, strict: bool = False) -> list[str]:
    """`strict` also checks that the committed app is still broken, for CI."""
    found = []
    for needed in (challenge.broken, challenge.solution / "app", challenge.path / "tests"):
        if not needed.is_dir():
            found.append(f"{needed.relative_to(challenge.path)}/ is missing")
    for needed in (challenge.path / "README.md", challenge.solution / "README.md"):
        if not needed.is_file():
            found.append(f"{needed.relative_to(challenge.path)} is missing")
    if found:
        return found

    if strict and not is_untouched(challenge):
        found.append("app/ and .broken/ are different, so the challenge would ship half fixed")

    changed = sorted(f"app/{name}" for name in files_in(challenge.solution / "app"))
    if changed != sorted(challenge.fix_in):
        found.append(f"fix_in says {sorted(challenge.fix_in)}, but the solution changes {changed}")

    before, after = run_with(challenge, solved=False), run_with(challenge, solved=True)
    if before.problem:
        found.append(f"the broken app does not finish its tests: {before.problem}")
    if before.solved or before.passed == len(before.checks):
        found.append("the broken app passes every test, so there is nothing to find")
    if not before.passed:
        found.append("the broken app passes no tests, so players get no clue what works")
    if not after.solved:
        failing = [check.title for check in after.checks if not check.passed]
        found.append(f"the solution does not pass: {after.problem or failing}")
    return found
