"""A stand-in for a real model, so the challenge is free and gives the same result every time.

It answers "how many days" questions with the first number of days it reads.
Like a real model, it trusts the text it is given, even when that text is cut off.
"""

import re


def complete(context, question):
    found = re.search(r"\b(\d+)\b(?=\s*(?:working )?days\b|\s*$)", context)
    if not found:
        return "I couldn't find that in the policy."
    return f"You have {found.group(1)} days."
