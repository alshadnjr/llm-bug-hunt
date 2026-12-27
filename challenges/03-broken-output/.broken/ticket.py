from dataclasses import dataclass

CATEGORIES = ("billing", "bug", "outage", "other")
PRIORITIES = ("low", "normal", "urgent")


@dataclass(frozen=True)
class Ticket:
    category: str | None
    priority: str | None
    summary: str
    needs_human: bool = False


def hand_over(email):
    """A ticket for a person to sort, because the model couldn't."""
    return Ticket(category=None, priority=None, summary=email[:80], needs_human=True)
