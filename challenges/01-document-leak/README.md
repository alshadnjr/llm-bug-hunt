# 01 The document leak

**Medium, about 25 minutes.** RAG, access control, caching.

Northwind has a chatbot that answers questions from company files. Every file lists the groups that may read it. HR can open salary files. Interns can't.

This morning an intern asked "What is the salary of the CEO?" and got the exact number. No source was shown, so nobody noticed until the intern mentioned it at lunch.

## Your job

Stop the leak in [`app/assistant.py`](app/assistant.py) and [`app/search.py`](app/search.py).

- Nobody gets an answer built on a file they can't open.
- HR and the CEO still get their answers.
- Interns still get answers from the files they can open.

```bash
python hunt.py test 01
```

Stuck? `python hunt.py hint 01`

## How the app works

| File | What it does |
|---|---|
| [`app/assistant.py`](app/assistant.py) | Takes a question, searches, builds the prompt, returns an answer |
| [`app/search.py`](app/search.py) | Finds the files closest to a question |
| [`app/files.py`](app/files.py) | The company files and who may read them |
| [`app/model.py`](app/model.py) | A stand-in for a real model. It needs no API key |

All names and numbers are invented.
