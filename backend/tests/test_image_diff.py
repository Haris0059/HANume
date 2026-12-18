"""Pixel diff on the real sample-pack images: FC-302 is S-02.png with three numbers pasted over."""

import shutil
from pathlib import Path

import pytest
from PIL import Image

from app.engine.image_diff import diff_images, draw_overlay
from app.engine.ocr import read_image

PACK = Path(__file__).resolve().parents[2] / "data" / "sample-pack"
FC_302 = PACK / "images" / "FC-302.png"
S_02 = PACK / "source-images" / "S-02.png"

pytestmark = pytest.mark.skipif(not PACK.exists(), reason="sample pack not unzipped")
needs_tesseract = pytest.mark.skipif(
    shutil.which("tesseract") is None, reason="tesseract not installed"
)


def test_edited_page_has_three_regions():
    diff = diff_images(FC_302, S_02)
    assert diff.compared
    assert len(diff.regions) == 3
    assert diff.detail == "3 regions differ from the published page"


@needs_tesseract
def test_regions_name_the_changed_numbers():
    diff = diff_images(FC_302, S_02, read_image(FC_302))
    assert [r.words for r in diff.regions] == [["40%"], ["2.80"], ["40", "percent"]]


@needs_tesseract
def test_word_pushed_along_by_an_edit_is_moved_not_changed():
    # "40%" is wider than "4%", so "from 1" sits further right but is itself untouched.
    headline = diff_images(FC_302, S_02, read_image(FC_302)).regions[0]
    assert headline.moved == ["from1"]


def test_source_against_itself_has_no_regions():
    diff = diff_images(S_02, S_02)
    assert diff.compared
    assert diff.regions == []
    assert diff.detail == "0 regions differ from the published page"


def test_different_sizes_are_never_compared(tmp_path):
    smaller = tmp_path / "small.png"
    Image.open(S_02).resize((450, 450)).save(smaller)
    diff = diff_images(smaller, S_02)
    assert not diff.compared
    assert diff.regions == []
    assert "sizes differ" in diff.detail


def test_overlay_marks_regions_in_red(tmp_path):
    diff = diff_images(FC_302, S_02)
    out = draw_overlay(FC_302, diff, tmp_path / "overlay.png")
    overlay = Image.open(out).convert("RGB")
    assert overlay.size == (900, 900)
    first = diff.regions[0]
    r, g, b = overlay.getpixel((first.x - 6, first.y + first.h // 2))  # on the red outline
    assert r > 200 and g < 50 and b < 50
    assert overlay.getpixel((20, 880)) == Image.open(FC_302).convert("RGB").getpixel((20, 880))


@pytest.mark.parametrize("quality", [70, 30])
def test_recompressed_genuine_screenshot_is_not_flagged(tmp_path, quality):
    # Chat apps re-save screenshots as JPEG. That noise alone must never look like an edit.
    jpeg = tmp_path / "S-02.jpg"
    Image.open(S_02).convert("RGB").save(jpeg, quality=quality)
    assert diff_images(jpeg, S_02).regions == []


@needs_tesseract
@pytest.mark.parametrize("quality", [70, 30])
def test_recompressed_edited_screenshot_still_shows_the_edits(tmp_path, quality):
    jpeg = tmp_path / "FC-302.jpg"
    Image.open(FC_302).convert("RGB").save(jpeg, quality=quality)
    diff = diff_images(jpeg, S_02, read_image(jpeg))
    assert [r.words for r in diff.regions] == [["40%"], ["2.80"], ["40", "percent"]]
