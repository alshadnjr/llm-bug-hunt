#!/usr/bin/env python3
"""Writes site/src/data/hunt.json from the real challenges, by really running them.

python scripts/site_data.py          update the file
python scripts/site_data.py --check  fail if the file is out of date (used in CI)
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from bughunt.challenges import all_challenges  # noqa: E402
from bughunt.verify import run_with  # noqa: E402

TARGET = ROOT / "site" / "src" / "data" / "hunt.json"


def checks(challenge, solved):
    return [
        {"title": check.title, "passed": check.passed, "message": check.message}
        for check in run_with(challenge, solved).checks
    ]


def build():
    rows = []
    for challenge in all_challenges():
        rows.append(
            {
                "number": challenge.number,
                "slug": challenge.slug,
                "title": challenge.title,
                "symptom": challenge.symptom,
                "difficulty": challenge.difficulty,
                "minutes": challenge.minutes,
                "skills": challenge.skills,
                "fixIn": challenge.fix_in,
                "hints": challenge.hints,
                "before": checks(challenge, solved=False),
                "after": checks(challenge, solved=True),
            }
        )
    warmup = all_challenges()[0]
    code = {
        "broken": (warmup.broken / "history.py").read_text(encoding="utf-8"),
        "fixed": (warmup.solution / "app/history.py").read_text(encoding="utf-8"),
    }
    return json.dumps({"challenges": rows, "warmup": code}, indent=2, ensure_ascii=False) + "\n"


if __name__ == "__main__":
    text = build()
    if "--check" in sys.argv:
        if not TARGET.exists() or TARGET.read_text(encoding="utf-8") != text:
            sys.exit("site/src/data/hunt.json is out of date. Run: python scripts/site_data.py")
        print("site data is up to date")
    else:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        TARGET.write_text(text, encoding="utf-8")
        print(f"wrote {TARGET.relative_to(ROOT)}")
