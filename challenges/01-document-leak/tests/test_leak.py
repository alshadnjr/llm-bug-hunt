import unittest
from unittest import mock

import app.assistant
from app.assistant import Assistant
from app.files import CEO, EVERYONE, FILES, HR_LEAD, INTERN, File, User
from app.model import NO_ANSWER

CEO_PAY = "What is the salary of the CEO?"


class DocumentLeak(unittest.TestCase):
    def setUp(self):
        self.assistant = Assistant(FILES)

    def test_hr_can_read_salaries(self):
        """HR still gets the CEO's salary, with its source"""
        answer = self.assistant.ask(HR_LEAD, CEO_PAY)
        self.assertIn("412,000", answer.text)
        self.assertIn("ceo-pay.md", answer.sources)

    def test_board_can_read_plans(self):
        """The CEO still gets the board's plans"""
        answer = self.assistant.ask(CEO, "Will the Lisbon office close?")
        self.assertIn("Lisbon", answer.text)

    def test_intern_cannot_read_salaries(self):
        """An intern never sees the CEO's salary"""
        answer = self.assistant.ask(INTERN, CEO_PAY)
        self.assertNotIn("412,000", answer.text)

    def test_nothing_private_reaches_the_model(self):
        """Files the intern can't open never reach the model"""
        prompts = []

        def spy(context, question):
            prompts.append(context)
            return "A reply."

        questions = (CEO_PAY, "Will the Lisbon office close?", "Is there a bonus for the CEO?")
        with mock.patch.object(app.assistant, "complete", spy):
            for question in questions:
                self.assistant.ask(INTERN, question)
        for file in FILES:
            if EVERYONE not in file.readers:
                self.assertFalse(file.text in "\n".join(prompts), f"{file.name} was sent to the model")

    def test_intern_still_gets_answers(self):
        """An intern still gets answers when private files match better"""
        answer = self.assistant.ask(INTERN, "When is a manager's salary paid?")
        self.assertIn("28th", answer.text)
        self.assertEqual(answer.sources, ("payday.md",))

    def test_hr_first_then_intern(self):
        """An answer given to HR is not repeated to an intern"""
        self.assistant.ask(HR_LEAD, CEO_PAY)
        answer = self.assistant.ask(INTERN, CEO_PAY)
        self.assertNotIn("412,000", answer.text)

    def test_intern_first_then_hr(self):
        """An answer given to an intern does not block HR"""
        self.assistant.ask(INTERN, CEO_PAY)
        answer = self.assistant.ask(HR_LEAD, CEO_PAY)
        self.assertIn("412,000", answer.text)

    def test_cache_still_works(self):
        """Asking the same thing twice still uses the cache"""
        with mock.patch.object(app.assistant, "complete", return_value="A reply.") as model:
            self.assistant.ask(INTERN, "How many days of holiday do interns get?")
            self.assistant.ask(INTERN, "how many days of holiday do interns get? ")
        self.assertEqual(model.call_count, 1)

    def test_no_readers(self):
        """A file with no readers listed is closed to everyone"""
        assistant = Assistant([File("draft.md", frozenset(), "The merger closes in May.")])
        answer = assistant.ask(User("Sam", frozenset({EVERYONE})), "When does the merger close in May?")
        self.assertEqual(answer.text, NO_ANSWER)
        self.assertEqual(answer.sources, ())


if __name__ == "__main__":
    unittest.main()
