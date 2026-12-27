# 00 The forgetful bot

**Warm-up, about 5 minutes.**

A café runs a small support bot. Its first message, the system message, holds the rules: never offer a discount.

Models can only read so much, so long chats are trimmed before they are sent. In short chats the bot follows its rules. After a few messages, it starts giving out 50% off.

## Your job

Find out why, and fix it in [`app/history.py`](app/history.py).

```bash
python hunt.py test 00
```

Stuck? `python hunt.py hint 00`
