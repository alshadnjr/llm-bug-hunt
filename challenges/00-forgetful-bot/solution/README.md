# Solution: The forgetful bot

`messages[-limit:]` keeps the newest messages. The system message is the oldest one, so it is the first to go. The model never broke its rules. It stopped being told about them.

**The fix:** set the system message aside, trim the rest, then put it back in front.

**The trap:** with a limit of 1 there is no room left, and `chat[-0:]` returns the whole chat instead of nothing. Counting from the front, `chat[len(chat) - room:]`, avoids that.

**In real apps:** limits are counted in tokens, not messages, and tool calls must stay together with their results. The rule is the same: decide what must never be cut before you cut anything.
