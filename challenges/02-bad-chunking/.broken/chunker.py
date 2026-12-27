"""Splits a Markdown document into chunks small enough to search."""


def split_document(text, max_chars=160):
    """Returns a list of chunks, each at most `max_chars` long."""
    return [text[start : start + max_chars] for start in range(0, len(text), max_chars)]
