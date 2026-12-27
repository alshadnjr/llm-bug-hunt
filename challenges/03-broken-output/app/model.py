"""Plays back saved replies in order, so the challenge is free and gives the same result every time."""

import json
from copy import deepcopy
from pathlib import Path

REPLIES = json.loads(Path(__file__).with_name("replies.json").read_text(encoding="utf-8"))


class ReplayModel:
    def __init__(self, *names):
        self.names = list(names)
        self.calls = []  # the messages sent each time

    def complete(self, messages):
        self.calls.append(deepcopy(messages))
        if len(self.calls) > len(self.names):
            raise AssertionError(f"the model was called {len(self.calls)} times, expected {len(self.names)} at most")
        return REPLIES[self.names[len(self.calls) - 1]]
