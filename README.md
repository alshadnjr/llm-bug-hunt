<p align="center"><a href="https://alshadnjr.github.io/llm-bug-hunt/"><img src="docs/demo.gif" width="100%" alt="The LLM Bug Hunt website: a green beetle walks over the title and flies off, another lifts its shell over leaked files, then a player finds a bug in five lines of Python"></a></p>

<h1 align="center">LLM Bug Hunt</h1>

<p align="center"><b>Small AI apps, broken on purpose. Find the bug, fix it, and run the tests to prove it.</b></p>

<p align="center">
  <a href="https://github.com/alshadnjr/llm-bug-hunt/actions/workflows/ci.yml"><img src="https://github.com/alshadnjr/llm-bug-hunt/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-0d2018" alt="Python 3.10 or newer">
  <img src="https://img.shields.io/badge/dependencies-none-0a5c3b" alt="No dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-f7b515" alt="MIT licence"></a>
</p>

<p align="center"><a href="https://alshadnjr.github.io/llm-bug-hunt/"><b>Catch your first bug in the browser</b></a></p>

A chatbot reads out the CEO's salary to an intern. A help bot says "3 days" when the policy says 30. Bugs like these rarely crash, so they are easy to miss. This repo lets you practise finding them, in apps small enough to read in five minutes.

## Start in under a minute

You need Git and Python 3.10 or newer. There is nothing to install, and no API key.

```bash
git clone https://github.com/alshadnjr/llm-bug-hunt
cd llm-bug-hunt
python hunt.py test 00
```

The test fails. That's the point.

```text
00 The forgetful bot

  pass  A short chat is sent as it is
  pass  The bot refuses a discount at the start of a chat
  FAIL  The bot still refuses a discount later in a long chat
        'Sure! Here is 50% off your next order.' != "I can't offer discounts,
        sorry."
  pass  The newest messages are the ones that stay
  pass  The result never goes over the limit, even a limit of 1

4 of 5 checks pass. Fix it in app/history.py
Stuck? python hunt.py hint 00
```

Open the file it names, fix the bug, and run the test again.

## The challenges

| | Challenge | What's going wrong | You practise | Time |
|:-:|---|---|---|---|
| <img src="site/public/beetles/hunter.webp" width="72" alt=""> | [**00 The forgetful bot**](challenges/00-forgetful-bot) | After a few messages, the bot forgets its own rules | Chat history, context limits | 5 min |
| <img src="site/public/beetles/leaker.webp" width="72" alt=""> | [**01 The document leak**](challenges/01-document-leak) | An intern asks about pay, and the chatbot reads out the CEO's salary | RAG, access control, caching | 25 min |
| <img src="site/public/beetles/splitter.webp" width="72" alt=""> | [**02 Bad chunking**](challenges/02-bad-chunking) | The policy says 30 days. The bot tells customers they have 3 | RAG, text splitting, retrieval | 30 min |
| <img src="site/public/beetles/babbler.webp" width="72" alt=""> | [**03 Broken output**](challenges/03-broken-output) | The AI adds a friendly sentence to its JSON, and the app crashes | Structured output, validation, retries | 30 min |

Every challenge has three hints and a written solution. The solutions also cover the tempting fixes that don't work, and what to do about the bug in a real app.

## Commands

| Command | What it does |
|---|---|
| `python hunt.py` | Lists the challenges and what you have caught |
| `python hunt.py test 01` | Runs a challenge's tests |
| `python hunt.py hint 01` | Shows the next hint, one at a time |
| `python hunt.py solution 01` | Explains the bug and the fix. It asks first if you haven't solved it |
| `python hunt.py reset 01` | Breaks the challenge again, and keeps a copy of your version |

On some systems the command is `python3` instead of `python`.

## Using it with a team

- **Training:** everyone starts from the same broken app, so you can compare how each person fixed it.
- **Interviews:** ask someone to talk through a challenge as they solve it. The solutions are in this repo, so what they explain tells you more than a pass.
- **Scripts:** `python hunt.py test 01 --json` prints the result as JSON, and exits with 0 only when every check passes.

## How it works

The apps are real, small Python programs. Only the model is replaced, by a few lines of code or by saved replies that behave the way a model would: it answers from whatever is in its prompt, right or wrong. That makes every run free and gives the same result every time.

```text
hunt.py            the command you run
bughunt/           finds challenges, runs tests, saves progress
challenges/        one folder per bug: app, tests, hints, solution
site/              the website (React, Three.js, GSAP)
tests/             tests for the engine and for the challenges themselves
```

Tests run in a separate process with a time limit, so an endless loop in your fix gets stopped and explained. Your progress is saved in `.hunt/`, on your computer only.

CI proves on Linux, macOS and Windows that every broken app fails, every solution passes, and the tempting wrong fixes get caught.

> [!WARNING]
> The code in `challenges/` is broken on purpose. Please don't copy it into a real app.

## Add a bug

Has an AI app ever fooled you? Turn it into a challenge. [CONTRIBUTING.md](CONTRIBUTING.md) shows how, and `python hunt.py verify` checks your work.

## Licence

[MIT](LICENSE). Made by [Alshadh](https://alshadh-portfolio.vercel.app).
