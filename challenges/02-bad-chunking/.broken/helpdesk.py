import re
from pathlib import Path

from app.chunker import split_document
from app.model import complete

POLICY = Path(__file__).with_name("policy.md").read_text(encoding="utf-8")
MAX_CHARS = 160

COMMON = set("a an and are by can do does for have how i in is it many my of on the to what when you your".split())


def words(text):
    return {word for word in re.findall(r"[a-z0-9]+", text.lower()) if word not in COMMON}


class Helpdesk:
    def __init__(self, document=POLICY):
        self.chunks = split_document(document, MAX_CHARS)

    def best_chunk(self, question):
        wanted = words(question)
        return max(self.chunks, key=lambda chunk: len(wanted & words(chunk)))

    def ask(self, question):
        return complete(self.best_chunk(question), question)
