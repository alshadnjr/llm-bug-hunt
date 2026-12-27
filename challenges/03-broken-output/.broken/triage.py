import json

from app.ticket import CATEGORIES, PRIORITIES, Ticket

PROMPT = f"""Sort this support email. Reply with JSON only, using these fields:
category: one of {", ".join(CATEGORIES)}
priority: one of {", ".join(PRIORITIES)}
summary: one short sentence"""


def triage(email, model):
    """Turns a support email into a ticket."""
    messages = [
        {"role": "system", "content": PROMPT},
        {"role": "user", "content": email},
    ]
    data = json.loads(model.complete(messages))
    return Ticket(
        category=data["category"],
        priority=data.get("priority", "low"),
        summary=data["summary"],
    )
