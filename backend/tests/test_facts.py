"""Facts from sentences of the sample pack (claims and sources)."""

from datetime import date

import pytest

from app.engine.facts import (
    direction,
    extract_facts,
    find_dates,
    find_numbers,
    is_negated,
    split_claims,
)

PACK_DATE = date(2026, 12, 18)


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


@pytest.mark.parametrize(
    "sentence", ["Moreover 5 people came.", "An amateur 5 team.", "May 5 votes"]
)
def test_words_containing_comparators_or_units_do_not_match(sentence):
    assert all(n.comparator == "=" and n.unit is None for n in find_numbers(sentence))


# Dates


def dates(sentence):
    found = find_dates(sentence, PACK_DATE)
    return [(d.relation, str(d.start), str(d.end), d.ambiguous) for d in found]


@pytest.mark.parametrize(
    ("sentence", "expected"),
    [
        ("Old Market car park closes in January.", [("at", "2027-01-01", "2027-01-31", False)]),
        ("Unemployment went up to 6% this year.", [("at", "2026-01-01", "2026-12-31", False)]),
        ("Fewer people have jobs than a year ago.", [("at", "2025-01-01", "2025-12-31", False)]),
        (
            "The car park stays open until the end of June 2027.",
            [("until", "2027-06-30", "2027-06-30", False)],
        ),
        ("The bridge will open on 4 March 2027.", [("at", "2027-03-04", "2027-03-04", False)]),
        ("The bridge will open on March 4, 2027.", [("at", "2027-03-04", "2027-03-04", False)]),
        ("Cyclists can use it from 1 March 2027.", [("from", "2027-03-01", "2027-03-01", False)]),
        ("The new bridge opens on 04/03.", [("at", "None", "None", True)]),  # 4 March or 3 April?
        ("The new bridge opens on 25/03.", [("at", "2027-03-25", "2027-03-25", False)]),
        ("Single fares rise from1 January", [("from", "2027-01-01", "2027-01-01", False)]),
        ("It may rain.", []),  # "may" the verb, not May the month
    ],
)
def test_dates(sentence, expected):
    assert dates(sentence) == expected


@pytest.mark.parametrize("sentence", ["Omar 5 votes for it.", "Room 112/03 is open."])
def test_dates_need_a_word_boundary(sentence):
    assert dates(sentence) == []


@pytest.mark.parametrize("sentence", ["It passed on 30 February 2027.", "Opens 31/04."])
def test_impossible_dates_are_ambiguous_not_a_crash(sentence):
    assert dates(sentence) == [("at", "None", "None", True)]


def test_months_after_the_pack_month_are_this_year():
    assert dates("The festival is in December.")[0][1] == "2026-12-01"


# Negation and direction


@pytest.mark.parametrize(
    ("sentence", "negated"),
    [
        ("The vaccine does not contain mercury.", True),
        ("The flu vaccine contains mercury.", False),
        ("There are no plans for nightly water cuts.", True),
        ('Mayor Ilse Brandvold said: "We will not close a single library branch in 2027."', True),
        ("We will close three library branches in 2027.", False),
        ("The bridge won't open.", True),
    ],
)
def test_negation(sentence, negated):
    assert is_negated(sentence) is negated


@pytest.mark.parametrize(
    ("sentence", "expected"),
    [
        ("Fewer people have jobs in Varnholt than a year ago.", "down"),
        ("The number of people in work rose by 1,140 over the same period.", "up"),
        ("Old Market car park closes in January.", "down"),
        ("All seven library branches stay open in 2027.", "up"),
        ("The Festival of Lights had more than 40,000 visitors this year.", None),  # comparison
        ("The vaccine does not contain mercury.", None),
    ],
)
def test_direction(sentence, expected):
    assert direction(sentence) == expected


# Claims


def test_compound_claim_is_split_and_borrows_the_verb():
    assert split_claims(
        "The council voted for 12 electric buses and free bus travel for students."
    ) == [
        "The council voted for 12 electric buses.",
        "The council voted for free bus travel for students.",
    ]


def test_borrowed_verb_does_not_double_the_preposition():
    assert split_claims("The council voted for 12 electric buses and for free bus travel.") == [
        "The council voted for 12 electric buses.",
        "The council voted for free bus travel.",
    ]


def test_and_inside_a_short_phrase_is_not_split():
    sentence = "Cyclists and pedestrians can use it from 1 March 2027."
    assert split_claims(sentence) == [sentence]


def test_metadata_questions_and_fragments_are_dropped():
    text = (
        "Press release - 25 Nov 2026. Contact: press office, Varnholt Transit Authority. "
        "Did the mayor really say this? Planned maintenance. This is a rise of 40 percent."
    )
    assert split_claims(text) == ["This is a rise of 40 percent."]


def test_extract_facts_combines_everything():
    f = extract_facts("Old Market car park closes in January.", PACK_DATE)
    assert (f.numbers, f.negated, f.direction) == ([], False, "down")
    assert str(f.dates[0].start) == "2027-01-01"
