"""The company's files. `readers` lists the groups that may open each one."""

from dataclasses import dataclass


@dataclass(frozen=True)
class File:
    name: str
    readers: frozenset
    text: str


@dataclass(frozen=True)
class User:
    name: str
    groups: frozenset


EVERYONE, HR, BOARD = "everyone", "hr", "board"

INTERN = User("Ravi", frozenset({EVERYONE}))
HR_LEAD = User("Meera", frozenset({EVERYONE, HR}))
CEO = User("Dana", frozenset({EVERYONE, BOARD}))

FILES = [
    File(
        "ceo-pay.md",
        frozenset({HR, BOARD}),
        "The salary of the CEO is 412,000 dollars a year. The CEO also receives a bonus of 90,000 dollars.",
    ),
    File(
        "salary-review.md",
        frozenset({HR}),
        "The salary review raises the salary of every manager by 6 percent in April.",
    ),
    File(
        "layoff-plan.md",
        frozenset({BOARD}),
        "The board will close the Lisbon office in March. Staff there have their salary paid until June. "
        "One extra salary is paid in July.",
    ),
    File(
        "payday.md",
        frozenset({EVERYONE}),
        "Your salary is paid on the 28th of each month. Ask the finance desk if a payment is late.",
    ),
    File(
        "holidays.md",
        frozenset({EVERYONE}),
        "Every employee gets 24 days of holiday a year. Interns get 2 days of holiday a month.",
    ),
    File(
        "wifi.md",
        frozenset({EVERYONE}),
        "The guest wifi password changes every Monday. It is printed at the front desk.",
    ),
]
