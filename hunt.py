#!/usr/bin/env python3
"""Start here: `python hunt.py` shows the challenges."""

import sys

if sys.version_info < (3, 10):
    sys.exit("LLM Bug Hunt needs Python 3.10 or newer. You have " + sys.version.split()[0] + ".")

from bughunt.cli import main

if __name__ == "__main__":
    sys.exit(main())
