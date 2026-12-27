# 02 Bad chunking

**Medium, about 30 minutes.** RAG, text splitting, retrieval.

Paperplane sells an online tool with a Starter plan and a Business plan. Its help bot answers from the refund policy.

The policy gives Starter customers 30 days to ask for a refund. The bot tells them 3. The policy is right and the search works. Something goes wrong in between.

## Your job

Fix how the policy is split in [`app/chunker.py`](app/chunker.py).

- Each chunk holds whole sentences and starts with its section heading.
- No chunk is longer than `max_chars`. The search tool can't take more, so raising the limit is not a fix.
- If one sentence is too long for a chunk, split it between words.
- No text is lost.

```bash
python hunt.py test 02
```

Stuck? `python hunt.py hint 02`

## How the app works

| File | What it does |
|---|---|
| [`app/chunker.py`](app/chunker.py) | Splits the policy into chunks |
| [`app/helpdesk.py`](app/helpdesk.py) | Finds the best chunk for a question and asks the model |
| [`app/policy.md`](app/policy.md) | The refund policy |
| [`app/model.py`](app/model.py) | A stand-in for a real model. It needs no API key |

The company and its policy are invented.
