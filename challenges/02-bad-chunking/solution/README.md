# Solution: Bad chunking

The app cut the policy every 160 characters, wherever that landed. One cut fell in the middle of "30 days". The first chunk ended with "within 3", and the next began with "0 days". The model read the 3 and answered with it.

That cut also separated text from its heading. The Starter and Business rules use almost the same words, so without a heading nothing says which plan a chunk is about. That is why the Business answer was wrong too.

**The fix**

1. Split the document at its headings.
2. Inside each section, collect whole sentences for as long as they fit.
3. Repeat the heading at the top of every chunk, and count its length.
4. Split between words only when one sentence is too long to fit.

**The traps**

- Raising `max_chars` moves the cut to another place. It doesn't remove it.
- Overlapping the chunks saves this one number, but the cuts still land inside sentences and the headings are still missing.

## In real apps

- Read your chunks. Ten minutes with the raw output finds more than a week of prompt changes.
- Count tokens, not characters, using the tokenizer of your embedding model.
- Treat tables, lists and code blocks as units. A table row without its header is as useless as a rule without its plan.
- Keep a short list of questions with known answers, and run it each time you change how documents are split.
