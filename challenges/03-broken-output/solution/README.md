# Solution: Broken output

The app trusted the model twice. It trusted the reply to be pure JSON, and it trusted the values inside.

**The fix has three parts**

1. **Find the JSON.** Try to read an object from each `{`. `raw_decode` stops where the object really ends, so text before and after it doesn't matter.
2. **Check every value.** Is the category allowed? Is the priority allowed? Is the summary a real sentence?
3. **Ask again, then stop.** Show the model its reply and the exact problem. After 3 attempts, a person takes over.

**The traps**

- A pattern such as `\{.*\}` grabs too much when the text after the JSON has a brace in it. `\{.*?\}` stops too early when a value has one.
- `data.get("priority", "low")` looks careful. It hides the problem, and it buried an outage. A crash is easier to notice than a wrong default.
- Retrying without a limit turns one bad email into an endless bill.

## In real apps

- Use your provider's structured output mode if it has one. It makes the shape reliable. It can't tell you whether "low" was the right priority, and a reply can still be cut off or refused.
- Libraries such as Pydantic or Zod do the checking with less code.
- Log every retry and every handover. A sudden rise is often the first sign that a prompt or a model changed.

OWASP covers trusting model output too easily under [Improper Output Handling](https://genai.owasp.org/llm-top-10/) in its Top 10 for LLM applications.
