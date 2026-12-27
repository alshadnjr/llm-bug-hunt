def trim_history(messages, limit):
    """Cut a long chat down to the newest messages."""
    if len(messages) <= limit:
        return messages
    return messages[-limit:]
