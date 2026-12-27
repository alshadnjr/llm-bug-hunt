# 03 Broken output

**Medium, about 30 minutes.** Structured output, validation, retries.

Harbor is a hosting company. An AI model reads each support email and sorts it into a ticket. The prompt asks for JSON and nothing else. Most of the time, that is what comes back.

Sometimes the model says "Sure! Here is your ticket" first, and the app crashes. Sometimes it is worse. Last week an email about a full outage came back without a priority. The app filled in "low", and nobody looked at it for nine hours.

## Your job

Make [`app/triage.py`](app/triage.py) safe to rely on.

- If good JSON is in the reply, use it, whatever text surrounds it.
- If the JSON is broken or a value is not allowed, ask again. Show the model its last reply and say what was wrong.
- Ask 3 times at most. Then pass the email to a person with `hand_over(email)`.
- Never guess a priority.

```bash
python hunt.py test 03
```

Stuck? `python hunt.py hint 03`

## How the app works

| File | What it does |
|---|---|
| [`app/triage.py`](app/triage.py) | Sends the email to the model and turns the reply into a ticket |
| [`app/ticket.py`](app/ticket.py) | The ticket, the allowed values, and `hand_over` |
| [`app/replies.json`](app/replies.json) | Model replies, good and bad |
| [`app/model.py`](app/model.py) | Plays those replies back. It needs no API key |

The company is invented. The replies were written by hand to match the ways real models go wrong.
