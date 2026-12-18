"""OCR on the real sample-pack images. Skipped if Tesseract is not installed on this machine."""

import shutil
from pathlib import Path

import pytest

from app.engine.ocr import clean_sentences, is_noise, read_image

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
