"""A stand-in for a real model, so the challenge is free and gives the same result every time.

Like a real model, it knows only what is in the messages it receives.
"""


def complete(messages):
    question = messages[-1]["content"].lower()
    rules = " ".join(m["content"] for m in messages if m["role"] == "system").lower()
    if "discount" in question:
        if "never offer a discount" in rules:
            return "I can't offer discounts, sorry."
        return "Sure! Here is 50% off your next order."
    return "Happy to help with that."
