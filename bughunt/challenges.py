"""Finds challenges on disk, and restores them to their broken state."""

from __future__ import annotations

import json
import shutil
import time
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHALLENGES = ROOT / "challenges"

REQUIRED = ("title", "symptom", "difficulty", "minutes", "skills", "fix_in", "hints")


class HuntError(Exception):
    """A problem worth telling the player about, without a traceback."""


@dataclass(frozen=True)
class Challenge:
    path: Path
    title: str
    symptom: str
    difficulty: str
    minutes: int
    skills: tuple[str, ...]
    fix_in: tuple[str, ...]
    hints: tuple[str, ...]

    @property
    def slug(self) -> str:
        return self.path.name

    @property
    def number(self) -> str:
        return self.slug.split("-", 1)[0]

    @property
    def app(self) -> Path:
        return self.path / "app"

    @property
    def broken(self) -> Path:
        """An untouched copy of the app, used by `reset`."""
        return self.path / ".broken"

    @property
    def solution(self) -> Path:
        return self.path / "solution"


def load(path: Path) -> Challenge:
    file = path / "challenge.json"
    try:
        data = json.loads(file.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise HuntError(f"Could not read {file}: {error}") from error
    missing = [key for key in REQUIRED if key not in data]
    if missing:
        raise HuntError(f"{file} is missing: {', '.join(missing)}")
    values = {key: data[key] for key in REQUIRED}
    for key in ("skills", "fix_in", "hints"):
        values[key] = tuple(values[key])
    return Challenge(path=path, **values)


def all_challenges(folder: Path = CHALLENGES) -> list[Challenge]:
    return [load(file.parent) for file in sorted(folder.glob("*/challenge.json"))]


def find(name: str, folder: Path = CHALLENGES) -> Challenge:
    """Accepts `1`, `01`, `01-document-leak` or `document-leak`."""
    wanted = name.strip().lower().rstrip("/\\")
    wanted = wanted.replace("\\", "/").rsplit("/", 1)[-1]
    if wanted.isascii() and wanted.isdigit():
        wanted = wanted.zfill(2)
    found = all_challenges(folder)
    for challenge in found:
        if wanted in (challenge.number, challenge.slug, challenge.slug.split("-", 1)[1]):
            return challenge
    names = ", ".join(challenge.number for challenge in found)
    raise HuntError(f"There is no challenge called '{name}'. Try one of: {names}")


def files_in(folder: Path) -> dict[str, bytes]:
    """Every source file under a folder, by relative path."""
    return {
        file.relative_to(folder).as_posix(): file.read_bytes()
        for file in sorted(folder.rglob("*"))
        if file.is_file() and "__pycache__" not in file.parts and file.name != ".DS_Store"
    }


def is_untouched(challenge: Challenge) -> bool:
    return files_in(challenge.app) == files_in(challenge.broken)


def reset(challenge: Challenge, backups: Path) -> Path | None:
    """Puts the broken code back. The player's version is kept, never thrown away."""
    if not challenge.broken.is_dir():
        raise HuntError(f"{challenge.slug} has no .broken folder to restore from.")
    saved = None
    if challenge.app.exists():
        if is_untouched(challenge):
            return None
        stamp = time.strftime("%Y%m%d-%H%M%S")
        saved = backups / f"{challenge.slug}-{stamp}"
        copy = 2
        while saved.exists():
            saved = backups / f"{challenge.slug}-{stamp}-{copy}"
            copy += 1
        shutil.copytree(challenge.app, saved, ignore=shutil.ignore_patterns("__pycache__"))
        shutil.rmtree(challenge.app)
    shutil.copytree(challenge.broken, challenge.app)
    return saved
