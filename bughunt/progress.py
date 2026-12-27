"""Remembers what the player has solved, in .hunt/ (ignored by git)."""

from __future__ import annotations

import json
import os
from pathlib import Path

from .challenges import ROOT


class Progress:
    def __init__(self, folder: Path | None = None):
        self.folder = folder or Path(os.environ.get("HUNT_HOME") or ROOT / ".hunt")
        self.file = self.folder / "progress.json"
        try:
            data = json.loads(self.file.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            data = {}
        # A damaged file should never stop someone playing, so start clean.
        self.data = {
            slug: row for slug, row in data.items() if isinstance(row, dict)
        } if isinstance(data, dict) else {}

    def _row(self, slug: str) -> dict:
        return self.data.setdefault(slug, {})

    def solved(self, slug: str) -> bool:
        return self.data.get(slug, {}).get("solved") is True

    def hints(self, slug: str) -> int:
        count = self.data.get(slug, {}).get("hints", 0)
        return count if isinstance(count, int) and count > 0 else 0

    def mark_solved(self, slug: str) -> None:
        self._row(slug)["solved"] = True
        self.save()

    def set_hints(self, slug: str, count: int) -> None:
        self._row(slug)["hints"] = count
        self.save()

    def clear(self, slug: str) -> None:
        self.data.pop(slug, None)
        self.save()

    def save(self) -> None:
        self.folder.mkdir(parents=True, exist_ok=True)
        temp = self.file.with_suffix(".tmp")
        temp.write_text(json.dumps(self.data, indent=2) + "\n", encoding="utf-8")
        os.replace(temp, self.file)
