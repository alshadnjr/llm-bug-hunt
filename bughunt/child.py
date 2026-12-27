"""Runs one challenge's tests in a separate process.

Usage: python -m bughunt.child <challenge folder> <events file>

Results go to the events file, one JSON object per line, so anything the
player prints while debugging cannot get mixed up with them.
"""

from __future__ import annotations

import json
import sys
import traceback
import unittest
import unittest.util
from pathlib import Path


def title_of(test: unittest.TestCase) -> str:
    return test.shortDescription() or test.id().rsplit(".", 1)[-1].replace("_", " ")


class Loader(unittest.TestLoader):
    """Runs tests in the order they are written, so the output tells a story."""

    def getTestCaseNames(self, testCaseClass):
        names = super().getTestCaseNames(testCaseClass)
        written = list(vars(testCaseClass))
        return sorted(names, key=lambda name: written.index(name) if name in written else -1)


def plain(message: str) -> str:
    """unittest adds a character diff under the first line. It is noise here."""
    first, *rest = message.strip().splitlines() or [""]
    notes = [line[2:].strip() if line.startswith(": ") else "" for line in rest]
    text = " ".join(filter(None, [first, *notes]))
    for prefix in ("False is not true : ", "True is not false : "):
        text = text.removeprefix(prefix)
    return text


class Recorder(unittest.TestResult):
    def __init__(self, folder: Path, stream):
        super().__init__()
        self.folder = folder
        self.stream = stream

    def write(self, event: str, test=None, **extra) -> None:
        row = {"event": event, **extra}
        if test is not None:
            row.update(id=test.id(), title=title_of(test))
        self.stream.write(json.dumps(row) + "\n")
        self.stream.flush()

    def where(self, trace) -> str:
        """The deepest line that belongs to the challenge's own app."""
        spot = ""
        for frame in traceback.extract_tb(trace):
            try:
                inside = Path(frame.filename).resolve().relative_to(self.folder)
            except ValueError:
                continue
            if inside.parts[0] == "app":
                spot = f"{inside.as_posix()}:{frame.lineno}"
        return spot

    def startTest(self, test):
        super().startTest(test)
        self.write("start", test)

    def addSuccess(self, test):
        self.write("pass", test)

    def addFailure(self, test, err):
        super().addFailure(test, err)
        self.write("fail", test, message=plain(str(err[1])), where="")

    def addError(self, test, err):
        super().addError(test, err)
        message = "".join(traceback.format_exception_only(err[0], err[1])).strip()
        self.write("fail", test, message=message, where=self.where(err[2]))

    def addSubTest(self, test, subtest, err):
        # unittest skips addSuccess when a subtest failed, so the test still
        # ends up with exactly one kind of result.
        if err is None:
            return
        if issubclass(err[0], test.failureException):
            self.addFailure(test, err)
        else:
            self.addError(test, err)

    def addSkip(self, test, reason):
        super().addSkip(test, reason)
        self.write("fail", test, message=f"Skipped: {reason}", where="")

    def addExpectedFailure(self, test, err):
        super().addExpectedFailure(test, err)
        self.write("fail", test, message="Marked as an expected failure", where="")

    def addUnexpectedSuccess(self, test):
        super().addUnexpectedSuccess(test)
        self.write("pass", test)


def main() -> None:
    folder = Path(sys.argv[1]).resolve()
    sys.dont_write_bytecode = True
    unittest.util._MAX_LENGTH = 400  # the default cuts useful values down to "[25 chars]"
    sys.path.insert(0, str(folder))
    with open(sys.argv[2], "w", encoding="utf-8") as stream:
        recorder = Recorder(folder, stream)
        suite = Loader().discover(str(folder / "tests"), top_level_dir=str(folder / "tests"))
        suite.run(recorder)
        recorder.write("done")


if __name__ == "__main__":
    main()
