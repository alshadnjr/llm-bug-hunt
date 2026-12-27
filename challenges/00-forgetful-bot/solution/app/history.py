def trim_history(messages, limit):
    """Cut a long chat down to the rules and the newest messages."""
    if len(messages) <= limit:
        return messages
    rules, chat = messages[0], messages[1:]
    room = limit - 1
    return [rules] + chat[len(chat) - room :]
