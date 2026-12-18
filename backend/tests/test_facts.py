"""Facts from sentences of the sample pack (claims and sources)."""

import pytest

from app.engine.facts import find_numbers


def values(sentence):
    return [(n.value, n.unit, n.comparator) for n in find_numbers(sentence)]


@pytest.mark.parametrize(
    ("sentence", "expected"),
    [
        ("This is a rise of 4 percent.", [(4, "%", "=")]),
        ("Bus fares are going up 40% in January!!", [(40, "%", "=")]),
        ("Unemployment in Varnholt was 6.0 percent in the third quarter of 2026.", [(6, "%", "=")]),
        (
            "From 1 January 2027, a single bus ticket will cost EUR 2.08, up from EUR 2.00.",
            [(2.08, "EUR", "="), (2.0, "EUR", "=")],
        ),
        (
            "The project cost EUR 38 million, EUR 3 million over budget.",
            [(38e6, "EUR", "="), (3e6, "EUR", "=")],
        ),
        ("The Festival of Lights had more than 40,000 visitors this year.", [(40000, None, ">")]),
        # "over the three days" means "during", not "more than": only a number right after counts
        (
            "Organisers counted 41,500 visitors over the three days",
            [(41500, None, "="), (3, None, "=")],
        ),
        ("Flu jabs are free for over-65s this winter.", [(65, None, ">")]),
        ("The number of people in work rose by 1,140 over the same period.", [(1140, None, "=")]),
        ("We will close three library branches in 2027.", [(3, None, "=")]),
        ("Unemployment in Varnholt went up to 6% this year.", [(6, "%", "=")]),  # rose to
        ("Tickets cost up to EUR 5.", [(5, "EUR", "<=")]),  # at most
        (
            "The council approved the purchase of 12 electric buses by 9 votes to 4.",
            [(12, None, "="), (9, None, "="), (4, None, "=")],
        ),
    ],
)
def test_numbers(sentence, expected):
    assert values(sentence) == expected


@pytest.mark.parametrize(
    "sentence",
    [
        "Water supply will be interrupted on 13 January 2027 from 09:00 to 15:00.",
        "The new bridge opens on 04/03.",
        "Single fares rise from1 January",
        "Pharmacies have stock until the end of February 2027.",
    ],
)
def test_dates_and_times_are_not_numbers(sentence):
    assert values(sentence) == []
