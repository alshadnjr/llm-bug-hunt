import unittest

from app.model import REPLIES, ReplayModel
from app.ticket import Ticket, hand_over
from app.triage import triage

EMAIL = "Help! All our sites have been down since 9 this morning."
OUTAGE = Ticket("outage", "urgent", "Every site is down")
BILLING = Ticket("billing", "normal", "Charged twice in May")


class BrokenOutput(unittest.TestCase):
    def test_clean(self):
        """Clean JSON becomes a ticket"""
        self.assertEqual(triage(EMAIL, ReplayModel("clean")), BILLING)

    def test_fenced(self):
        """JSON inside a code block works, without asking again"""
        self.assertEqual(triage(EMAIL, ReplayModel("fenced")), BILLING)

    def test_chatty(self):
        """JSON with friendly text around it works, without asking again"""
        self.assertEqual(triage(EMAIL, ReplayModel("chatty")), OUTAGE)

    def test_braces(self):
        """Stray braces in the text and in the values do no harm"""
        ticket = triage(EMAIL, ReplayModel("braces"))
        self.assertEqual(ticket.summary, "The page prints {name} instead of a name }")

    def test_missing_priority(self):
        """A missing priority is asked for again, never guessed"""
        self.assertEqual(triage(EMAIL, ReplayModel("no_priority", "good_outage")), OUTAGE)

    def test_bad_values(self):
        """Values that are not allowed are never accepted"""
        for name in ("odd_priority", "wrong_type", "empty_summary", "a_list"):
            with self.subTest(reply=name):
                self.assertEqual(triage(EMAIL, ReplayModel(name, "good_outage")), OUTAGE)

    def test_cut_off(self):
        """A reply that was cut off is asked for again"""
        self.assertEqual(triage(EMAIL, ReplayModel("cut_off", "good_outage")), OUTAGE)

    def test_retry_explains(self):
        """The second request shows the model its reply and what was wrong"""
        model = ReplayModel("odd_priority", "good_outage")
        triage(EMAIL, model)
        self.assertEqual(len(model.calls), 2, "the model should be asked twice")
        first, second = model.calls
        self.assertEqual(second[: len(first)], first, "the second request should keep the original messages")
        added = " ".join(message["content"] for message in second[len(first) :])
        self.assertIn(REPLIES["odd_priority"], added)
        self.assertEqual(second[-1]["role"], "user")
        self.assertIn("priority", second[-1]["content"])

    def test_gives_up(self):
        """After 3 bad replies, a person gets the email"""
        model = ReplayModel("no_json", "cut_off", "odd_priority")
        self.assertEqual(triage(EMAIL, model), hand_over(EMAIL))
        self.assertEqual(len(model.calls), 3)

    def test_third_time(self):
        """A good third reply is still used"""
        self.assertEqual(triage(EMAIL, ReplayModel("no_json", "cut_off", "good_outage")), OUTAGE)


if __name__ == "__main__":
    unittest.main()
