"""OCR on the real sample-pack images. Skipped if Tesseract is not installed on this machine."""

import shutil
from pathlib import Path

import pytest

from app.engine.ocr import (
    OcrResult,
    Quote,
    _clean_url,
    _drop_repeated_paragraphs,
    clean_sentences,
    is_noise,
    read_image,
    read_structure,
)
from app.engine.reference import load_pack

PACK = Path(__file__).resolve().parents[2] / "data" / "sample-pack"

pytestmark = [
    pytest.mark.skipif(shutil.which("tesseract") is None, reason="tesseract not installed"),
    pytest.mark.skipif(not PACK.exists(), reason="sample pack not unzipped"),
]


def test_edited_page_reads_url_and_changed_numbers():
    result = read_image(PACK / "images" / "FC-302.png")
    assert "transit.varnholt.example/news/fares-2027" in result.lines
    text = " ".join(result.lines)
    assert "40%" in text
    assert "EUR 2.80" in text
    assert "This is a rise of 40 percent" in text
    assert result.mean_conf > 85


def test_original_page_reads_real_numbers():
    text = " ".join(read_image(PACK / "source-images" / "S-02.png").lines)
    assert "This is a rise of 4 percent." in text
    assert "EUR 2.08," in text


def test_dark_quote_card_is_read_without_inverting():
    lines = read_image(PACK / "images" / "FC-311.png").lines
    assert "We will close three library" in lines
    assert "Ilse Brandvold" in lines
    assert "Mayor of Varnholt" in lines


def test_words_have_boxes_and_point_to_their_line():
    result = read_image(PACK / "images" / "FC-302.png")
    word = next(w for w in result.words if w.text == "2.80")
    assert word.w > 0 and word.h > 0
    assert "2.80" in result.lines[word.line]


# ── Step 2: noise filter + sentences ──


@pytest.mark.parametrize(
    "line",
    ["09:41 4G 82%", "12:05 LTE 7%", "128 replies 412 reposts 1,030 likes", "1.2K views", "66"],
)
def test_noise_lines(line):
    assert is_noise(line)


@pytest.mark.parametrize(
    "line",
    ["09:00 to 15:00", "13 January 2027", "Monthly passes stay at EUR 45.", "We have 66 buses"],
)
def test_content_lines_are_kept(line):
    assert not is_noise(line)


def test_social_post_becomes_clean_sentences():
    sentences = clean_sentences(read_image(PACK / "images" / "FC-307.png"))
    assert sentences == [
        "Varnholt Water Board @varnholtwater - 9 Dec",
        "Planned maintenance.",
        "Water supply in the Harbour district will be interrupted on 13 January 2027 "
        "from 09:00 to 15:00.",
        "No other districts are affected.",
        "water.varnholt.example",  # kept on its own line for step 3 (find the source)
    ]


def test_lines_of_one_sentence_are_joined():
    sentences = clean_sentences(read_image(PACK / "source-images" / "S-02.png"))
    assert "From 1 January 2027, a single bus ticket will cost EUR 2.08, up from EUR 2.00." in (
        sentences
    )
    assert "09:41 4G 82%" not in sentences


# ── Step 3 + 4: where the image comes from, quote cards ──


@pytest.fixture(scope="module")
def pack():
    return load_pack(PACK)


def structure(path, pack):
    publishers, sources = pack
    return read_structure(read_image(PACK / path), publishers, sources)


def test_fc302_edited_page_is_tied_to_its_source_by_url(pack):
    t = structure("images/FC-302.png", pack)
    assert (t.source_id, t.publisher_id, t.found_by) == ("S-02", "P-3", "url")
    assert "This is a rise of 40 percent" in t.claims
    # the address bar and the garbled header are "where from", not claims
    assert not any("varnholt.example" in c or "nholt T t" in c for c in t.claims)
    assert t.quote is None


def test_s02_original_page_is_tied_to_its_source_by_url(pack):
    t = structure("source-images/S-02.png", pack)
    assert (t.source_id, t.publisher_id, t.found_by) == ("S-02", "P-3", "url")
    assert "This is a rise of 4 percent." in t.claims


def test_fc307_post_is_tied_to_publisher_by_domain(pack):
    t = structure("images/FC-307.png", pack)
    assert (t.source_id, t.publisher_id, t.found_by) == (None, "P-4", "domain")
    assert t.claims == [
        "Planned maintenance.",
        "Water supply in the Harbour district will be interrupted on 13 January 2027 "
        "from 09:00 to 15:00.",
        "No other districts are affected.",
    ]


def test_fc310_real_quote_card(pack):
    t = structure("images/FC-310.png", pack)
    assert t.quote == Quote(
        text="We will not close a single library branch in 2027.",
        speaker="Ilse Brandvold",
        speaker_title="Mayor of Varnholt",
    )
    assert t.claims == ["We will not close a single library branch in 2027."]
    assert t.source_id is None and t.publisher_id is None


def test_fc311_altered_quote_card(pack):
    t = structure("images/FC-311.png", pack)
    assert t.quote.text == "We will close three library branches in 2027."
    assert t.quote.speaker == "Ilse Brandvold"


@pytest.mark.parametrize(
    "url",
    [
        "https://transit.varnholt.example/news/fares-2027",
        "http://www.transit.varnholt.example/news/fares-2027/",
        "transit.varnholt.example/news/fares-2027",
    ],
)
def test_urls_are_compared_without_scheme_www_or_slash(url):
    assert _clean_url(url) == "transit.varnholt.example/news/fares-2027"


def test_two_identical_paragraphs_keep_one_copy():
    paras = [["Schools reopen on 7 January."], ["Schools reopen on 7 January."], ["Other."]]
    assert _drop_repeated_paragraphs(paras) == [["Schools reopen on 7 January."], ["Other."]]


def test_image_without_text_gives_no_claims(pack):
    empty = OcrResult(words=[], lines=[], mean_conf=0.0)
    t = read_structure(empty, *pack)
    assert t.claims == [] and t.quote is None and t.found_by is None
