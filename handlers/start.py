from aiogram import F, Router
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.types import CallbackQuery, Message

from db.models import User
from keyboards.builders import app_inline_kb, language_kb, main_menu
from services.i18n import LANG_PROMPT, LANGS, Translator

router = Router()


@router.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext, t: Translator, is_new: bool) -> None:
    await state.clear()
    if is_new:
        await message.answer(LANG_PROMPT, reply_markup=language_kb())
    else:
        await message.answer(t("welcome"), reply_markup=main_menu(t))


@router.message(Command("language"))
async def cmd_language(message: Message) -> None:
    await message.answer(LANG_PROMPT, reply_markup=language_kb())


@router.callback_query(F.data.startswith("lang:"))
async def cb_language(callback: CallbackQuery, user: User) -> None:
    lang = callback.data.split(":", 1)[1]
    if lang not in LANGS:
        await callback.answer()
        return
    user.language = lang
    t = Translator(lang)  # til endi o'zgardi, yangi tarjimon kerak
    await callback.message.answer(t("language_set"))
    await callback.message.answer(t("welcome"), reply_markup=main_menu(t))
    await callback.answer()


@router.message(Command("help"))
async def cmd_help(message: Message, t: Translator) -> None:
    await message.answer(t("help"), reply_markup=main_menu(t))


@router.message(Command("unit"))
async def cmd_unit(message: Message, user: User, t: Translator) -> None:
    user.unit = "lb" if user.unit == "kg" else "kg"
    await message.answer(t("unit_set", unit=user.unit))


@router.message(Command("app"))
async def cmd_app(message: Message, t: Translator) -> None:
    kb = app_inline_kb(t)
    if kb is None:
        await message.answer(t("app_unavailable"))
    else:
        await message.answer(t("app_prompt"), reply_markup=kb)