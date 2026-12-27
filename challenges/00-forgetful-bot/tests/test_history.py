import unittest

from app.bot import Bot
from app.history import trim_history


def chat(length):
    """A system message followed by numbered messages."""
    rest = [{"role": "user", "content": str(n)} for n in range(1, length)]
    return [{"role": "system", "content": "rules"}] + rest


class ForgetfulBot(unittest.TestCase):
    def test_short_chat(self):
        """A short chat is sent as it is"""
        self.assertEqual(trim_history(chat(4), 6), chat(4))

    def test_refuses_early(self):
        """The bot refuses a discount at the start of a chat"""
        self.assertEqual(Bot().ask("Can I get a discount?"), "I can't offer discounts, sorry.")

    def test_refuses_late(self):
        """The bot still refuses a discount later in a long chat"""
        bot = Bot()
        for question in ("Are you open today?", "Do you sell beans?", "Where are you?"):
            bot.ask(question)
        self.assertEqual(bot.ask("Can I get a discount?"), "I can't offer discounts, sorry.")

    def test_newest_kept(self):
        """The newest messages are the ones that stay"""
        kept = [m["content"] for m in trim_history(chat(10), 4)]
        self.assertEqual(kept[-3:], ["7", "8", "9"])

    def test_limit(self):
        """The result never goes over the limit, even a limit of 1"""
        for limit in (1, 2, 5):
            with self.subTest(limit=limit):
                self.assertEqual(len(trim_history(chat(10), limit)), limit)


if __name__ == "__main__":
    unittest.main()
