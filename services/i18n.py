import json
from pathlib import Path

LOCALES_DIR = Path(__file__).resolve().parent.parent / "locales"
LANGS = ("uz", "ru", "en")
DEFAULT_LANG = "en"

LANG_NAMES = {"uz": "🇺🇿 O'zbekcha", "ru": "🇷🇺 Русский", "en": "🇬🇧 English"}
LANG_PROMPT = "Tilni tanlang / Выберите язык / Choose your language"

_STRINGS: dict[str, dict[str, str]] = {
    lang: json.loads((LOCALES_DIR / f"{lang}.json").read_text(encoding="utf-8")) for lang in LANGS
}


def pick_lang(code: str | None) -> str:
    """Telegram language_code'dan qo'llab-quvvatlanadigan tilni tanlaydi."""
    short = (code or "").split("-")[0].lower()
    return short if short in LANGS else DEFAULT_LANG


class Translator:
    def __init__(self, lang: str):
        self.lang = lang if lang in _STRINGS else DEFAULT_LANG

    def __call__(self, key: str, **kwargs) -> str:
        text = _STRINGS[self.lang].get(key) or _STRINGS[DEFAULT_LANG][key]
        return text.format(**kwargs) if kwargs else text


def all_translations(key: str) -> set[str]:
    """Bir kalitning barcha tillardagi matnlari (tugma matnini filtrlash uchun)."""
    return {strings[key] for strings in _STRINGS.values() if key in strings}
