"""The commands a player types."""

from __future__ import annotations

import argparse
import json
import os
import sys
import textwrap

from . import challenges as store
from .challenges import Challenge, HuntError
from .progress import Progress
from .runner import Report, run

WIDTH = 78


class Style:
    def __init__(self, on: bool):
        self.on = on

    def __call__(self, code: str, text: str) -> str:
        return f"\033[{code}m{text}\033[0m" if self.on else text

    def bold(self, text):
        return self("1", text)

    def dim(self, text):
        return self("2", text)

    def good(self, text):
        return self("32", text)

    def bad(self, text):
        return self("31", text)


def wrap(text: str, indent: str = "  ") -> str:
    lines = []
    for paragraph in text.splitlines():
        lines += textwrap.wrap(
            paragraph, WIDTH, initial_indent=indent, subsequent_indent=indent, break_long_words=False
        ) or [""]
    return "\n".join(lines)


def show_board(progress: Progress, style: Style) -> None:
    found = store.all_challenges()
    print(f"\n{style.bold('LLM Bug Hunt')}\n")
    for challenge in found:
        solved = progress.solved(challenge.slug)
        mark = style.good("caught") if solved else style.dim("loose ")
        print(f"  {challenge.number}  {mark}  {style.bold(challenge.title)}")
        print(style.dim(f"              {challenge.difficulty}, about {challenge.minutes} minutes"))
    left = [challenge for challenge in found if not progress.solved(challenge.slug)]
    if left:
        print(f"\nNext: read {left[0].path.relative_to(store.ROOT).as_posix()}/README.md, then run")
        print(f"  python hunt.py test {left[0].number}\n")
    else:
        print(f"\n{style.good('You caught every bug.')}\n")


def show_report(challenge: Challenge, report: Report, style: Style) -> None:
    print(f"\n{style.bold(f'{challenge.number} {challenge.title}')}\n")
    for check in report.checks:
        print(f"  {style.good('pass') if check.passed else style.bad('FAIL')}  {check.title}")
        if not check.passed:
            message = check.message if len(check.message) < 1200 else check.message[:1200] + " ..."
            print(style.dim(wrap(message, " " * 8)))
            if check.where:
                print(style.dim(f"        at {check.where}"))
    if report.problem:
        if report.checks:
            print()
        print(style.bad(wrap(report.problem)))
    if report.output:
        print(f"\n{style.bold('Printed while testing')}\n{textwrap.indent(report.output[-4000:], '  ')}")
    print()


def cmd_test(args, progress: Progress, style: Style) -> int:
    challenge = store.find(args.challenge)
    report = run(challenge.path, timeout=args.timeout)
    if report.solved:
        progress.mark_solved(challenge.slug)
    if args.json:
        print(json.dumps({"challenge": challenge.slug, **report.as_dict()}, indent=2))
        return 0 if report.solved else 1

    show_report(challenge, report, style)
    if report.solved:
        print(style.good(f"Caught it. All {len(report.checks)} checks pass."))
        print(f"Compare notes: python hunt.py solution {challenge.number}\n")
        return 0
    print(f"{report.passed} of {len(report.checks)} checks pass. Fix it in {', '.join(challenge.fix_in)}")
    print(f"Stuck? python hunt.py hint {challenge.number}\n")
    return 1


def cmd_hint(args, progress: Progress, style: Style) -> int:
    challenge = store.find(args.challenge)
    total = len(challenge.hints)
    count = min(progress.hints(challenge.slug) + 1, total)
    progress.set_hints(challenge.slug, count)
    print()
    for number, hint in enumerate(challenge.hints[:count], 1):
        print(style.bold(f"Hint {number} of {total}"))
        print(wrap(hint) + "\n")
    if count == total:
        print(f"That was the last hint. The full answer: python hunt.py solution {challenge.number}\n")
    return 0


def cmd_solution(args, progress: Progress, style: Style) -> int:
    challenge = store.find(args.challenge)
    if not progress.solved(challenge.slug) and not args.yes:
        question = f"You haven't caught {challenge.number} yet. Show the answer anyway? [y/N] "
        try:
            reply = input(question) if sys.stdin.isatty() else None
        except EOFError:  # on Windows, an empty input can still claim to be a terminal
            reply = None
        if reply is None:
            raise HuntError(f"{challenge.number} isn't solved yet. Add --yes to see the answer anyway.")
        if reply.strip().lower() not in ("y", "yes"):
            print("Good call. Keep hunting.")
            return 0
    folder = challenge.solution.relative_to(store.ROOT).as_posix()
    print("\n" + (challenge.solution / "README.md").read_text(encoding="utf-8").strip())
    print(f"\n{style.dim(f'The fixed code is in {folder}/app')}\n")
    return 0


def cmd_reset(args, progress: Progress, style: Style) -> int:
    challenge = store.find(args.challenge)
    saved = store.reset(challenge, progress.folder / "backups")
    progress.clear(challenge.slug)
    print(f"{challenge.number} is broken again.")
    if saved:
        print(f"Your version was saved in {saved}")
    return 0


def cmd_status(args, progress: Progress, style: Style) -> int:
    if not args.json:
        show_board(progress, style)
        return 0
    rows = [
        {
            "challenge": challenge.slug,
            "title": challenge.title,
            "solved": progress.solved(challenge.slug),
            "hints_used": progress.hints(challenge.slug),
        }
        for challenge in store.all_challenges()
    ]
    print(json.dumps(rows, indent=2))
    return 0


def cmd_verify(args, progress: Progress, style: Style) -> int:
    from .verify import problems_with

    chosen = [store.find(args.challenge)] if args.challenge else store.all_challenges()
    failed = False
    for challenge in chosen:
        problems = problems_with(challenge, strict=args.strict)
        failed = failed or bool(problems)
        print(f"  {style.bad('FAIL') if problems else style.good('ok  ')}  {challenge.slug}")
        for problem in problems:
            print(wrap(problem, " " * 8))
    return 1 if failed else 0


def seconds(text: str) -> float:
    value = float(text)
    if not 0 < value <= 3600:
        raise argparse.ArgumentTypeError("must be between 0 and 3600 seconds")
    return value


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="python hunt.py", description="Small LLM apps, broken on purpose.")
    commands = parser.add_subparsers(dest="command", metavar="command")

    def add(name, handler, text):
        command = commands.add_parser(name, help=text, description=text)
        command.set_defaults(handler=handler)
        return command

    status = add("status", cmd_status, "list the challenges and what you have caught")
    status.add_argument("--json", action="store_true", help="print the result as JSON")

    test = add("test", cmd_test, "run a challenge's tests")
    test.add_argument("challenge", help="a number or name, such as 01")
    test.add_argument("--json", action="store_true", help="print the result as JSON")
    test.add_argument("--timeout", type=seconds, default=20, help="seconds before giving up (default 20)")

    add("hint", cmd_hint, "show the next hint").add_argument("challenge")

    solution = add("solution", cmd_solution, "explain the bug and the fix")
    solution.add_argument("challenge")
    solution.add_argument("--yes", action="store_true", help="don't ask first")

    add("reset", cmd_reset, "break a challenge again, keeping a copy of your version").add_argument("challenge")

    verify = add("verify", cmd_verify, "for contributors: check that challenges are fair")
    verify.add_argument("challenge", nargs="?")
    verify.add_argument("--strict", action="store_true", help="also check that app/ is still broken")
    return parser


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")
    args = build_parser().parse_args(argv)
    style = Style(sys.stdout.isatty() and "NO_COLOR" not in os.environ)
    try:
        progress = Progress()
        if not args.command:
            show_board(progress, style)
            return 0
        return args.handler(args, progress, style)
    except HuntError as error:
        print(error, file=sys.stderr)
        return 2
    except BrokenPipeError:
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
        return 0
    except (KeyboardInterrupt, EOFError):
        print("\nStopped.")
        return 130
