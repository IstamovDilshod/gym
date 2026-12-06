from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    ReplyKeyboardMarkup,
    WebAppInfo,
)
from aiogram.utils.keyboard import InlineKeyboardBuilder

import config
from db.models import Exercise
from services.i18n import LANG_NAMES, LANGS

GROUPS = ("chest", "back", "shoulders", "arms", "legs", "abs")


def language_kb() -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for lang in LANGS:
        kb.button(text=LANG_NAMES[lang], callback_data=f"lang:{lang}")
    kb.adjust(1)
    return kb.as_markup()


def main_menu(t) -> ReplyKeyboardMarkup:
    rows = []
    if config.WEBAPP_URL:
        rows.append([KeyboardButton(text=t("btn_app"), web_app=WebAppInfo(url=config.WEBAPP_URL))])
    rows.append([KeyboardButton(text=t("btn_workout")), KeyboardButton(text=t("btn_history"))])
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True)


def app_inline_kb(t) -> InlineKeyboardMarkup | None:
    if not config.WEBAPP_URL:
        return None
    return InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text=t("btn_app"), web_app=WebAppInfo(url=config.WEBAPP_URL))]]
    )


def groups_kb(t) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for group in GROUPS:
        kb.button(text=t(f"group_{group}"), callback_data=f"grp:{group}")
    kb.adjust(2)
    kb.row(InlineKeyboardButton(text=t("btn_finish"), callback_data="fin"))
    return kb.as_markup()


def exercises_kb(t, exercises: list[Exercise]) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    for ex in exercises:
        kb.button(text=ex.display_name(t.lang), callback_data=f"ex:{ex.id}")
    kb.adjust(1)
    kb.row(InlineKeyboardButton(text=t("btn_back"), callback_data="back"))
    return kb.as_markup()


def logging_kb(t) -> InlineKeyboardMarkup:
    kb = InlineKeyboardBuilder()
    kb.button(text=t("btn_change"), callback_data="back")
    kb.button(text=t("btn_finish"), callback_data="fin")
    kb.adjust(2)
    return kb.as_markup()