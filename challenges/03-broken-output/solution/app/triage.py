import json

from app.ticket import CATEGORIES, PRIORITIES, Ticket, hand_over

ATTEMPTS = 3

PROMPT = f"""Sort this support email. Reply with JSON only, using these fields:
category: one of {", ".join(CATEGORIES)}
priority: one of {", ".join(PRIORITIES)}
summary: one short sentence"""


def triage(email, model):
    """Turns a support email into a ticket, or passes it to a person."""
    messages = [
        {"role": "system", "content": PROMPT},
        {"role": "user", "content": email},
    ]
    for _ in range(ATTEMPTS):
        reply = model.complete(messages)
        try:
            return read_ticket(reply)
        except ValueError as problem:
            messages += [
                {"role": "assistant", "content": reply},
                {"role": "user", "content": f"That reply can't be used: {problem}. Send the corrected JSON only."},
            ]
    return hand_over(email)


def read_ticket(reply):
    """The ticket in a reply. Raises ValueError, saying what is wrong, if there isn't one."""
    data = find_object(reply)
    if data.get("category") not in CATEGORIES:
        raise ValueError(f"category must be one of {', '.join(CATEGORIES)}")
    if data.get("priority") not in PRIORITIES:
        raise ValueError(f"priority must be one of {', '.join(PRIORITIES)}")
    summary = data.get("summary")
    if not isinstance(summary, str) or not summary.strip():
        raise ValueError("summary must be a short sentence")
    return Ticket(data["category"], data["priority"], summary)


def find_object(text):
    """The first JSON object in the text, ignoring whatever surrounds it."""
    decoder = json.JSONDecoder()
    start = text.find("{")
    while start != -1:
        try:
            return decoder.raw_decode(text, start)[0]
        except ValueError:
            start = text.find("{", start + 1)
    raise ValueError("there is no complete JSON object in it")
