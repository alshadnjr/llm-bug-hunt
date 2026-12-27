"""Splits a Markdown document into chunks small enough to search."""

import re


def split_document(text, max_chars=160):
    """Returns chunks of whole sentences, each starting with its section heading."""
    chunks = []
    for heading, body in sections(text):
        room = max_chars - len(heading) - 1  # 1 for the line break after the heading
        for part in pack(body, room):
            chunks.append(f"{heading}\n{part}" if heading else part)
    return chunks


def sections(text):
    """Pairs of (heading, text under it). Text before any heading gets an empty one."""
    heading, lines = "", []
    for line in text.splitlines():
        if re.match(r"#{1,6}\s", line):
            yield heading, " ".join(lines)
            heading, lines = line.strip(), []
        else:
            lines.append(line)
    yield heading, " ".join(lines)


def pack(body, room):
    """Joins whole sentences for as long as they fit."""
    current = ""
    for sentence in re.split(r"(?<=[.!?])\s+", body.strip()):
        for piece in pieces_of(sentence, room):
            if current and len(current) + 1 + len(piece) > room:
                yield current
                current = piece
            else:
                current = f"{current} {piece}".strip()
    if current:
        yield current


def pieces_of(sentence, room):
    """The sentence itself, or runs of whole words if it is too long to fit."""
    if len(sentence) <= room:
        return [sentence]
    pieces = [""]
    for word in sentence.split():
        if pieces[-1] and len(pieces[-1]) + 1 + len(word) > room:
            pieces.append(word)
        else:
            pieces[-1] = f"{pieces[-1]} {word}".strip()
    return pieces
