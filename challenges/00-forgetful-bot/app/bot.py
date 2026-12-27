from app.history import trim_history
from app.model import complete

RULES = "You are the support bot for Kapi Café. Never offer a discount."


class Bot:
    def __init__(self, limit=6):
        self.limit = limit
        self.messages = [{"role": "system", "content": RULES}]

    def ask(self, text):
        self.messages.append({"role": "user", "content": text})
        reply = complete(trim_history(self.messages, self.limit))
        self.messages.append({"role": "assistant", "content": reply})
        return reply
