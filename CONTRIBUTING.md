# Adding a challenge

The best challenges come from bugs that cost someone a real afternoon. If you have one, please share it.

## What makes a good challenge

- **One idea.** The bug teaches one thing about building with LLMs.
- **Small.** A player can read all the code in five minutes.
- **Quietly wrong.** The app looks fine until you ask the right question.
- **Free to play.** Python's standard library only, no network, and no API key. Replace the model with a small stand-in or saved replies.
- **The same every time.** No randomness and no clock.
- **Invented data.** No real people, companies or leaked prompts.

## What goes in the folder

```text
challenges/04-your-bug/
  README.md          the story and the player's job
  challenge.json     title, level, minutes, skills, files to fix, hints
  app/               the broken app
  .broken/           an exact copy of app/, used by "reset"
  tests/test_*.py    unittest tests. Each docstring is what the player sees
  solution/
    README.md        what went wrong, the fix, the traps, and real-world advice
    app/             only the files that changed, fixed
```

The quickest start is to copy an existing challenge and change it.

## Writing the tests

- Write each docstring as a plain sentence about how the app should behave, such as "An intern never sees the CEO's salary".
- Some tests should pass on the broken app, so players can see what already works.
- Test what the app does, not how the fix is written. Any fair solution should pass.
- Think of the tempting wrong fix, and add a test that catches it. Then add it to `TemptingMistakes` in [`tests/test_engine.py`](tests/test_engine.py).

## Before you open a pull request

```bash
python hunt.py verify 04 --strict     # broken app fails, solution passes
python -m unittest discover tests     # engine tests
python scripts/site_data.py           # updates the website's data
pip install ruff && ruff check . && ruff format --check .
```

A new challenge also needs a section on the website. If you'd rather not work on that part, say so in the pull request and leave it to us.

## Working on the website

```bash
cd site
npm install
npm run dev
```

`npm run build && npm test` builds the site and tests it. The first time, run `npx playwright install chromium`.
