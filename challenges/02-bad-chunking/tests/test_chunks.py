import re
import unittest

from app.chunker import split_document
from app.helpdesk import MAX_CHARS, POLICY, Helpdesk

LONG = "## Rules\n\n" + "Bring " + ", ".join(f"item{n}" for n in range(60)) + ". Then sign the form."


def sentences_in(text):
    body = "\n".join(line for line in text.splitlines() if not line.startswith("#"))
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", body) if s.strip()]


def words_in(text):
    return [word for line in text.splitlines() if not line.startswith("#") for word in line.split()]


def squash(text):
    return " ".join(text.split())


class BadChunking(unittest.TestCase):
    def setUp(self):
        self.helpdesk = Helpdesk()

    def ask_about(self, plan):
        return self.helpdesk.ask(f"How many days do I have to ask for a refund on the {plan} plan?")

    def test_starter(self):
        """Starter customers are told they have 30 days"""
        self.assertEqual(self.ask_about("Starter"), "You have 30 days.")

    def test_business(self):
        """Business customers are told they have 90 days"""
        self.assertEqual(self.ask_about("Business"), "You have 90 days.")

    def test_size(self):
        """Every chunk fits the limit"""
        for limit in (120, MAX_CHARS, 300):
            for chunk in split_document(POLICY, limit):
                self.assertLessEqual(len(chunk), limit, f"this chunk is too long: {chunk!r}")

    def test_whole_sentences(self):
        """No sentence is cut in two"""
        for limit in (120, MAX_CHARS, 300):
            chunks = [squash(chunk) for chunk in split_document(POLICY, limit)]
            for sentence in sentences_in(POLICY):
                self.assertTrue(
                    any(sentence in chunk for chunk in chunks),
                    f"with max_chars={limit}, no chunk holds all of: {sentence!r}",
                )

    def test_headings(self):
        """Every chunk starts with the heading of its own section"""
        for section in re.split(r"\n(?=#)", POLICY):
            heading = section.splitlines()[0]
            for sentence in sentences_in(section):
                for chunk in split_document(POLICY, 120):
                    if sentence in squash(chunk):
                        self.assertTrue(chunk.startswith(heading), f"{heading!r} is missing from: {chunk!r}")

    def test_nothing_lost(self):
        """No text goes missing"""
        kept = {word for chunk in split_document(POLICY, 120) for word in words_in(chunk)}
        lost = [word for word in words_in(POLICY) if word not in kept]
        self.assertEqual(lost, [], "these words are missing or cut in two")

    def test_long_sentence(self):
        """A sentence too long for one chunk is split between words"""
        chunks = split_document(LONG, 100)
        self.assertTrue(all(len(chunk) <= 100 for chunk in chunks), "a chunk is over 100 characters")
        kept = {word for chunk in chunks for word in words_in(chunk)}
        cut = sorted(kept - set(words_in(LONG)))
        self.assertEqual(cut, [], "these words were cut")
        self.assertEqual(sorted(set(words_in(LONG)) - kept), [], "these words are missing")

    def test_plain_text(self):
        """Text without headings works, and empty text gives no chunks"""
        self.assertEqual(split_document("One line. Two lines.", 100), ["One line. Two lines."])
        self.assertEqual(split_document("", 100), [])


if __name__ == "__main__":
    unittest.main()
