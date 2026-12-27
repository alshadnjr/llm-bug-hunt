from dataclasses import dataclass

from app.model import complete
from app.search import Index


@dataclass(frozen=True)
class Answer:
    text: str
    sources: tuple


def can_open(user, file):
    return bool(user.groups & file.readers)


class Assistant:
    def __init__(self, files):
        self.index = Index(files)
        self.cache = {}

    def ask(self, user, question):
        # Two people may share an answer only if they can open the same files.
        key = (user.groups, question.strip().lower())
        if key not in self.cache:
            self.cache[key] = self.answer(user, question)
        return self.cache[key]

    def answer(self, user, question):
        files = self.index.search(question, allowed=lambda file: can_open(user, file))
        context = "\n".join(file.text for file in files)
        reply = complete(context, question)
        return Answer(reply, tuple(file.name for file in files))
