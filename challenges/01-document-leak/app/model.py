"""A stand-in for a real model, so the challenge is free and gives the same result every time.

Like a real model, it answers from whatever is in its prompt. It has no idea
who is asking, or who was meant to see what.
"""

import re

from app.search import words

NO_ANSWER = "I couldn't find that in the files you can open."


def complete(context, question):
    """Returns the sentence from the context that fits the question best."""
    wanted = set(words(question))
    best, best_score = NO_ANSWER, 0
    for sentence in re.split(r"(?<=[.!?])\s+", context):
        score = len(wanted & set(words(sentence)))
        if score > best_score:
            best, best_score = sentence, score
    return best
