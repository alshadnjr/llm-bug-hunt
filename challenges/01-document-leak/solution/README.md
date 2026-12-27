# Solution: The document leak

There are two leaks.

## 1. The permission check runs too late

The app searched every file, put the results in the prompt, and only then checked what the person could open. By that point the model had already read the salary file. The check hid the source and left the secret in the answer.

**The fix:** check permissions inside the search, before anything is ranked.

**The trap:** filtering the search results afterwards stops the leak and breaks the bot. The search returns the 2 best matches. If both are private, the intern is left with nothing, even though a file they can open answers the question. Filter first, then take the best 2.

## 2. The cache doesn't know who asked

Answers were stored by question alone. When HR asked first, the intern got HR's answer from the cache, and no permission check ran at all.

**The fix:** make the person's access part of the cache key. Using their groups, not their name, means people with the same access still share answers.

## In real apps

- Give the vector database the person's permissions as a filter on the query. Most support this.
- Telling the model "don't reveal salaries" in the prompt is not access control. If the model can read it, a determined person can get it out.
- Check every place an answer is stored: caches, logs, chat history, analytics.
- When someone loses access to a file, answers cached from it need to go too.

OWASP lists this under [Vector and Embedding Weaknesses](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/) in its Top 10 for LLM applications.
