"""Finds the files closest to a question.

Real apps use embeddings. Counting shared words, with rare words worth more,
behaves the same way here and needs nothing installed.
"""

import math
import re

COMMON = set("a an and are by do does each every i in is it of on the to what when will".split())


def words(text):
    return [word for word in re.findall(r"[a-z0-9]+", text.lower()) if word not in COMMON]


class Index:
    def __init__(self, files):
        self.files = list(files)
        self.words = {file.name: words(file.text) for file in self.files}

    def rarity(self, word):
        found_in = sum(word in found for found in self.words.values())
        return math.log(1 + len(self.files) / found_in) if found_in else 0.0

    def score(self, question, file):
        found = self.words[file.name]
        return sum(self.rarity(word) * found.count(word) for word in set(words(question)))

    def search(self, question, allowed, limit=2):
        """The best matching files that `allowed` says yes to, best first."""
        scored = [(self.score(question, file), file) for file in self.files if allowed(file)]
        scored = [pair for pair in scored if pair[0] > 0]
        scored.sort(key=lambda pair: pair[0], reverse=True)
        return [file for _, file in scored[:limit]]
