"""Bazaga va Telegramga bog'liq bo'lmagan mantiq testlari: `pytest` bilan ishga tushiring."""
import re
import string
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest

from services.i18n import LANGS, Translator, _STRINGS, all_translations, pick_lang
from services.one_rm import epley
from services.parser import parse_set
from services.units import KG_PER_LB, fmt, from_kg, to_kg


# ---------- parser ----------

@pytest.mark.parametrize(
    "text, expected",
    [
        ("80x8", (80.0, 8)),
        ("80 x 8", (80.0, 8)),
        ("80X8", (80.0, 8)),
        ("80*8", (80.0, 8)),
        ("80×8", (80.0, 8)),
        ("80х8", (80.0, 8)),  # kirill "х"
        ("80 8", (80.0, 8)),
        ("62.5x10", (62.5, 10)),
        ("62,5 10", (62.5, 10)),
        ("  100x5  ", (100.0, 5)),
        ("0x12", (0.0, 12)),  # tana vazni
    ],
)
def test_parse_valid(text, expected):
    assert parse_set(text) == expected


@pytest.mark.parametrize(
    "text",
    ["", "abc", "80", "80x", "x8", "808", "80x0", "80x101", "1001x5", "-80x8", "80x8x2", "80 kg 8", "80x8.5"],
)
def test_parse_invalid(text):
    assert parse_set(text) is None


def test_parse_none():
    assert parse_set(None) is None


# ---------- 1RM ----------

def test_epley():
    assert epley(100, 1) == 100
    assert epley(100, 10) == pytest.approx(133.333, rel=1e-3)
    assert epley(80, 8) == pytest.approx(80 * (1 + 8 / 30))


# ---------- birliklar ----------

def test_units_roundtrip():
    assert to_kg(100, "kg") == 100
    assert to_kg(100, "lb") == pytest.approx(100 * KG_PER_LB)
    assert from_kg(to_kg(225, "lb"), "lb") == pytest.approx(225)


def test_fmt():
    assert fmt(80.0) == "80"
    assert fmt(62.5) == "62.5"
    assert fmt(62.54) == "62.5"
    assert fmt(0) == "0"


# ---------- tillar ----------

def _placeholders(text: str) -> set[str]:
    return {name for _, name, _, _ in string.Formatter().parse(text) if name}


def test_all_languages_have_same_keys():
    base = set(_STRINGS["en"])
    for lang in LANGS:
        assert set(_STRINGS[lang]) == base, f"{lang}: kalitlar mos emas"


def test_placeholders_match_across_languages():
    for key, en_text in _STRINGS["en"].items():
        for lang in LANGS:
            assert _placeholders(_STRINGS[lang][key]) == _placeholders(en_text), f"{lang}.{key}"


def test_format_strings_render():
    t = Translator("uz")
    assert "80" in t("set_saved", exercise="X", weight="80", unit="kg", reps=8, n=1, orm="101")


def test_every_group_has_a_label_and_no_empty_strings():
    for lang in LANGS:
        for group in ("chest", "back", "shoulders", "arms", "legs", "abs"):
            assert _STRINGS[lang][f"group_{group}"].strip()
        assert all(v.strip() for v in _STRINGS[lang].values())


def test_menu_buttons_are_distinct_across_languages():
    # Tugma matni bo'yicha filtr noaniq bo'lmasligi uchun
    assert len(all_translations("btn_workout")) == 3
    assert len(all_translations("btn_history")) == 3


def test_pick_lang():
    assert pick_lang("uz") == "uz"
    assert pick_lang("ru-RU") == "ru"
    assert pick_lang("de") == "en"
    assert pick_lang(None) == "en"


def test_translator_falls_back_to_english():
    assert Translator("xx").lang == "en"


# ---------- namuna mashqlar ----------

def test_seed_data_is_consistent():
    # db.models SQLAlchemy talab qiladi; seed ro'yxatini matn sifatida o'qiymiz.
    source = (Path(__file__).resolve().parent.parent / "db" / "seed_exercises.py").read_text(encoding="utf-8")
    rows = re.findall(r'^\s*\("([a-z_]+)", "([a-z]+)", ".+?", ".+?", ".+?"\),$', source, flags=re.M)
    keys = [k for k, _ in rows]
    assert len(keys) == len(set(keys)), "takroriy key"
    assert {g for _, g in rows} == {"chest", "back", "shoulders", "arms", "legs", "abs"}
    assert 28 <= len(rows) <= 40
