"""Tests for the engine. Run with: python -m unittest discover tests"""

import contextlib
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from bughunt import challenges, cli  # noqa: E402
from bughunt.challenges import HuntError  # noqa: E402
from bughunt.progress import Progress  # noqa: E402
from bughunt.runner import run  # noqa: E402
from bughunt.verify import problems_with, run_with  # noqa: E402


class TempCase(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name).resolve()

    def challenge(self, app="value = 1\n", test="self.assertEqual(value, 2)"):
        folder = self.temp / "09-example"
        for name in ("app", ".broken", "solution/app", "tests"):
            (folder / name).mkdir(parents=True, exist_ok=True)
        (folder / "app/code.py").write_text(app)
        (folder / ".broken/code.py").write_text(app)
        (folder / "solution/app/code.py").write_text("value = 2\n")
        for name in ("README.md", "solution/README.md"):
            (folder / name).write_text("text")
        (folder / "tests/test_code.py").write_text(
            "import unittest\nfrom app.code import *\n\n"
            "class T(unittest.TestCase):\n"
            '    def test_b_first(self):\n        """Works"""\n'
            f'    def test_a_second(self):\n        """The one that matters"""\n        {test}\n'
        )
        (folder / "challenge.json").write_text(
            json.dumps(
                dict(
                    title="T",
                    symptom="S",
                    difficulty="Easy",
                    minutes=1,
                    skills=["x"],
                    fix_in=["app/code.py"],
                    hints=["h"],
                )
            )
        )
        return challenges.load(folder)


class Runner(TempCase):
    def test_reports_each_check_in_order(self):
        report = run(self.challenge().path)
        self.assertEqual(
            [(c.title, c.passed) for c in report.checks], [("Works", True), ("The one that matters", False)]
        )
        self.assertEqual(report.checks[1].message, "1 != 2")
        self.assertFalse(report.solved)

    def test_endless_loop_is_stopped_and_named(self):
        report = run(self.challenge(test="\n        while True: pass").path, timeout=3)
        self.assertIn("never finished: 'The one that matters'", report.problem)
        self.assertFalse(report.solved)

    def test_syntax_error(self):
        report = run(self.challenge(app="def broken(:\n").path)
        self.assertFalse(report.solved)
        self.assertIn("SyntaxError", report.checks[0].message)

    def test_error_points_at_the_app(self):
        report = run(self.challenge(app="def boom():\n    return 1 / 0\n", test="boom()").path)
        self.assertEqual(report.checks[1].where, "app/code.py:2")

    def test_quitting_early_does_not_count_as_solved(self):
        for app in ("import sys\nsys.exit(0)\n", "import os\nos._exit(0)\n"):
            with self.subTest(app=app):
                self.assertFalse(run(self.challenge(app=app).path).solved)

    def test_printing_does_not_break_the_report(self):
        report = run(self.challenge(app='print(\'{"event": "done"}\')\nvalue = 2\n').path)
        self.assertTrue(report.solved)
        self.assertIn("event", report.output)

    def test_skipping_a_check_does_not_pass_it(self):
        report = run(self.challenge(test='self.skipTest("later")').path)
        self.assertFalse(report.solved)

    def test_a_failing_subtest_fails_the_check_once(self):
        test = "\n        for n in (1, 2, 3):\n            with self.subTest(n=n): self.assertEqual(n, 2)"
        report = run(self.challenge(test=test).path)
        self.assertEqual([c.passed for c in report.checks], [True, False])
        self.assertEqual(report.checks[1].message, "1 != 2")


class Finding(unittest.TestCase):
    def test_names(self):
        for name in ("1", "01", "document-leak", "01-Document-Leak", "challenges/01-document-leak/"):
            self.assertEqual(challenges.find(name).number, "01")

    def test_unknown(self):
        for name in ("99", "", "..", "²"):
            with self.assertRaises(HuntError):
                challenges.find(name)


class Reset(TempCase):
    def test_keeps_a_copy_of_the_players_work(self):
        challenge = self.challenge()
        (challenge.app / "code.py").write_text("value = 'mine'\n")
        first = challenges.reset(challenge, self.temp / "backups")
        self.assertEqual((first / "code.py").read_text(), "value = 'mine'\n")
        self.assertTrue(challenges.is_untouched(challenge))
        (challenge.app / "code.py").write_text("value = 'again'\n")
        second = challenges.reset(challenge, self.temp / "backups")
        self.assertNotEqual(first, second)

    def test_nothing_to_do(self):
        self.assertIsNone(challenges.reset(self.challenge(), self.temp / "backups"))

    def test_restores_a_deleted_app(self):
        challenge = self.challenge()
        shutil.rmtree(challenge.app)
        challenges.reset(challenge, self.temp / "backups")
        self.assertTrue(challenges.is_untouched(challenge))


class SavedProgress(TempCase):
    def test_round_trip(self):
        Progress(self.temp).mark_solved("01")
        Progress(self.temp).set_hints("01", 2)
        again = Progress(self.temp)
        self.assertTrue(again.solved("01"))
        self.assertEqual(again.hints("01"), 2)
        again.clear("01")
        self.assertFalse(Progress(self.temp).solved("01"))

    def test_damaged_files_are_ignored(self):
        for text in ("{", "[]", "null", '{"01": 5}', '{"01": {"hints": "x"}}'):
            (self.temp / "progress.json").write_text(text)
            progress = Progress(self.temp)
            self.assertFalse(progress.solved("01"))
            self.assertEqual(progress.hints("01"), 0)


class Commands(TempCase):
    """Runs real commands, with progress kept out of the player's own folder."""

    def hunt(self, *args):
        env = {**os.environ, "HUNT_HOME": str(self.temp), "NO_COLOR": "1"}
        return subprocess.run(
            [sys.executable, str(ROOT / "hunt.py"), *args],
            capture_output=True,
            text=True,
            env=env,
            stdin=subprocess.DEVNULL,
            encoding="utf-8",
        )

    def test_board_lists_every_challenge(self):
        out = self.hunt().stdout
        for challenge in challenges.all_challenges():
            self.assertIn(challenge.title, out)

    def test_failing_test_exits_1(self):
        result = self.hunt("test", "0", "--json")
        report = json.loads(result.stdout)
        self.assertEqual(result.returncode, 0 if report["solved"] else 1)
        self.assertEqual(report["challenge"], "00-forgetful-bot")

    def test_hints_come_one_at_a_time_and_stop(self):
        seen = [self.hunt("hint", "1").stdout.count("Hint ") for _ in range(4)]
        self.assertEqual(seen, [1, 2, 3, 3])

    def test_solution_asks_first(self):
        refused = self.hunt("solution", "1")
        self.assertEqual(refused.returncode, 2)
        self.assertNotIn("cache key", refused.stdout + refused.stderr)
        self.assertIn("cache key", self.hunt("solution", "1", "--yes").stdout)

    def test_solution_question(self):
        answers = {"y": (0, True), "n": (0, False), "": (0, False), EOFError: (2, False)}
        for answer, (code, shown) in answers.items():
            out = io.StringIO()
            reply = {"side_effect": answer} if answer is EOFError else {"return_value": answer}
            with (
                self.subTest(answer=answer),
                mock.patch.dict(os.environ, HUNT_HOME=str(self.temp)),
                mock.patch("builtins.input", **reply),
                mock.patch("sys.stdin.isatty", return_value=True),
                contextlib.redirect_stdout(out),
                contextlib.redirect_stderr(io.StringIO()),
            ):
                self.assertEqual(cli.main(["solution", "1"]), code)
                self.assertEqual("cache key" in out.getvalue(), shown)

    def test_bad_input_is_explained(self):
        result = self.hunt("test", "42")
        self.assertEqual(result.returncode, 2)
        self.assertIn("Try one of", result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        self.assertEqual(self.hunt("test", "1", "--timeout", "0").returncode, 2)

    def test_status_json(self):
        rows = json.loads(self.hunt("status", "--json").stdout)
        self.assertEqual(len(rows), len(challenges.all_challenges()))

    def test_solving_is_remembered(self):
        challenge = self.challenge(app="value = 2\n")
        out = io.StringIO()
        with (
            mock.patch.dict(os.environ, HUNT_HOME=str(self.temp / "home")),
            mock.patch.object(challenges, "find", return_value=challenge),
            contextlib.redirect_stdout(out),
        ):
            self.assertEqual(cli.main(["test", "9"]), 0)
            self.assertTrue(Progress().solved("09-example"))
        self.assertIn("Caught it", out.getvalue())


class Verify(TempCase):
    def test_a_fair_challenge(self):
        self.assertEqual(problems_with(self.challenge(), strict=True), [])

    def test_unfair_challenges(self):
        solved = self.challenge(app="value = 2\n")
        self.assertIn("nothing to find", " ".join(problems_with(solved)))
        half_fixed = self.challenge()
        (half_fixed.app / "code.py").write_text("value = 3\n")
        self.assertIn("half fixed", " ".join(problems_with(half_fixed, strict=True)))
        wrong = self.challenge()
        (wrong.solution / "app/code.py").write_text("value = 3\n")
        self.assertIn("does not pass", " ".join(problems_with(wrong)))


def failed_titles(slug, file, *swaps):
    """Swaps code in the official solution for a tempting mistake, and tests that."""
    challenge = challenges.find(slug)
    with tempfile.TemporaryDirectory() as temp:
        copy = Path(temp).resolve() / challenge.slug
        shutil.copytree(challenge.broken, copy / "app")
        shutil.copytree(challenge.path / "tests", copy / "tests")
        shutil.copytree(challenge.solution / "app", copy / "app", dirs_exist_ok=True)
        code = (copy / file).read_text(encoding="utf-8")
        for old, new in swaps:
            assert old in code, f"{old!r} is not in {file}"
            code = code.replace(old, new)
        (copy / file).write_text(code, encoding="utf-8")
        return [check.title for check in run(copy).checks if not check.passed]


class TemptingMistakes(unittest.TestCase):
    """Each solution warns about traps. The tests have to catch every one."""

    def test_00_empty_slice(self):
        failed = failed_titles("00", "app/history.py", ("chat[len(chat) - room :]", "chat[-room:]"))
        self.assertEqual(failed, ["The result never goes over the limit, even a limit of 1"])

    def test_01_filter_after_search(self):
        failed = failed_titles(
            "01",
            "app/assistant.py",
            (
                "allowed=lambda file: can_open(user, file))",
                "allowed=lambda file: True)\n        files = [file for file in files if can_open(user, file)]",
            ),
        )
        self.assertIn("An intern still gets answers when private files match better", failed)

    def test_01_shared_cache(self):
        failed = failed_titles(
            "01", "app/assistant.py", ("(user.groups, question.strip().lower())", "question.strip().lower()")
        )
        self.assertIn("An answer given to HR is not repeated to an intern", failed)

    def test_01_no_cache(self):
        failed = failed_titles("01", "app/assistant.py", ("if key not in self.cache:", "if True:"))
        self.assertEqual(failed, ["Asking the same thing twice still uses the cache"])

    def test_02_no_heading(self):
        failed = failed_titles("02", "app/chunker.py", ('f"{heading}\\n{part}" if heading else part', "part"))
        self.assertIn("Every chunk starts with the heading of its own section", failed)

    def test_02_forgets_heading_length(self):
        failed = failed_titles("02", "app/chunker.py", ("max_chars - len(heading) - 1", "max_chars"))
        self.assertIn("Every chunk fits the limit", failed)

    def test_03_greedy_pattern(self):
        find = "return decoder.raw_decode(text, start)[0]"
        for pattern in (r"\{.*\}", r"\{.*?\}"):
            failed = failed_titles(
                "03",
                "app/triage.py",
                (find, f'import re; return json.loads(re.search(r"{pattern}", text, re.S).group())'),
                ('start = text.find("{", start + 1)', "break"),
            )
            self.assertTrue(failed, pattern)

    def test_03_guessed_priority(self):
        failed = failed_titles(
            "03", "app/triage.py", ('data.get("priority") not in', 'data.setdefault("priority", "low") not in')
        )
        self.assertIn("A missing priority is asked for again, never guessed", failed)

    def test_03_too_many_attempts(self):
        self.assertIn(
            "After 3 bad replies, a person gets the email",
            failed_titles("03", "app/triage.py", ("ATTEMPTS = 3", "ATTEMPTS = 9")),
        )


class RealChallenges(unittest.TestCase):
    def test_every_challenge_is_fair(self):
        for challenge in challenges.all_challenges():
            with self.subTest(challenge=challenge.slug):
                self.assertEqual(problems_with(challenge), [])

    def test_results_never_change(self):
        for challenge in challenges.all_challenges():
            results = {str([(c.title, c.passed) for c in run_with(challenge, False).checks]) for _ in range(3)}
            self.assertEqual(len(results), 1, challenge.slug)


if __name__ == "__main__":
    unittest.main()
