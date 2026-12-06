import html

from aiogram import F, Router
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message
from sqlalchemy.ext.asyncio import AsyncSession

from db import crud
from db.models import Exercise, User
from keyboards.builders import GROUPS, exercises_kb, groups_kb, logging_kb, main_menu
from services.i18n import Translator, all_translations
from services.one_rm import epley
from services.parser import parse_set
from services.units import fmt, from_kg, to_kg

router = Router()


class Flow(StatesGroup):
    logging = State()  # mashq tanlangan, set kutilmoqda


def _name(ex: Exercise, t: Translator) -> str:
    return html.escape(ex.display_name(t.lang))


# ---------- mashg'ulotni boshlash ----------

@router.message(Command("workout"))
@router.message(F.text.in_(all_translations("btn_workout")))
async def start_or_resume(message: Message, session: AsyncSession, user: User, t: Translator, state: FSMContext) -> None:
    await state.clear()
    workout = await crud.get_active_workout(session, user.id)
    if workout:
        await message.answer(t("workout_resumed"))
    else:
        await crud.start_workout(session, user.id)
        await message.answer(t("workout_started"))
    await message.answer(t("choose_group"), reply_markup=groups_kb(t))


@router.callback_query(F.data == "back")
async def cb_back(callback: CallbackQuery, t: Translator, state: FSMContext) -> None:
    await state.clear()
    await callback.message.answer(t("choose_group"), reply_markup=groups_kb(t))
    await callback.answer()


@router.callback_query(F.data.startswith("grp:"))
async def cb_group(callback: CallbackQuery, session: AsyncSession, user: User, t: Translator) -> None:
    group = callback.data.split(":", 1)[1]
    if group not in GROUPS:
        await callback.answer()
        return
    exercises = await crud.list_exercises(session, user.id, group)
    await callback.message.edit_text(t("choose_exercise"), reply_markup=exercises_kb(t, exercises))
    await callback.answer()


@router.callback_query(F.data.startswith("ex:"))
async def cb_exercise(callback: CallbackQuery, session: AsyncSession, user: User, t: Translator, state: FSMContext) -> None:
    workout = await crud.get_active_workout(session, user.id)
    if not workout:
        await callback.message.answer(t("no_active"), reply_markup=main_menu(t))
        await callback.answer()
        return
    try:
        exercise_id = int(callback.data.split(":", 1)[1])
    except ValueError:
        await callback.answer()
        return
    exercise = await crud.get_exercise(session, user.id, exercise_id)
    if not exercise:
        await callback.answer()
        return

    await state.set_state(Flow.logging)
    await state.update_data(exercise_id=exercise.id)

    text = t("exercise_hint", exercise=_name(exercise, t))
    previous = await crud.last_session_sets(session, user.id, exercise.id, workout.id)
    if previous:
        started_at, sets = previous
        line = ", ".join(f"{fmt(from_kg(s.weight_kg, user.unit))}×{s.reps}" for s in sets)
        text += "\n\n" + t("last_time", date=started_at.strftime("%d.%m"), sets=line)
    await callback.message.edit_text(text, reply_markup=logging_kb(t))
    await callback.answer()


# ---------- tugatish ----------

@router.callback_query(F.data == "fin")
async def cb_finish(callback: CallbackQuery, session: AsyncSession, user: User, t: Translator, state: FSMContext) -> None:
    await state.clear()
    workout = await crud.get_active_workout(session, user.id)
    if not workout:
        await callback.message.answer(t("no_active"), reply_markup=main_menu(t))
        await callback.answer()
        return
    summary = await crud.finish_workout(session, workout)
    if summary is None:
        await callback.message.answer(t("workout_empty"), reply_markup=main_menu(t))
    else:
        await callback.message.answer(
            t(
                "workout_finished",
                exercises=summary.exercises,
                sets=summary.sets,
                volume=fmt(from_kg(summary.volume_kg, user.unit)),
                unit=user.unit,
                minutes=summary.minutes,
            ),
            reply_markup=main_menu(t),
        )
    await callback.answer()


# ---------- /undo va /history ----------

@router.message(Command("undo"))
async def cmd_undo(message: Message, session: AsyncSession, user: User, t: Translator) -> None:
    workout = await crud.get_active_workout(session, user.id)
    removed = await crud.delete_last_set(session, workout) if workout else None
    if not removed:
        await message.answer(t("undo_nothing"))
        return
    await message.answer(
        t(
            "undo_done",
            exercise=_name(removed.exercise, t),
            weight=fmt(from_kg(removed.weight_kg, user.unit)),
            unit=user.unit,
            reps=removed.reps,
        )
    )


@router.message(Command("history"))
@router.message(F.text.in_(all_translations("btn_history")))
async def cmd_history(message: Message, session: AsyncSession, user: User, t: Translator) -> None:
    items = await crud.recent_workouts(session, user.id)
    if not items:
        await message.answer(t("history_empty"))
        return
    lines = [
        t(
            "history_item",
            date=w.started_at.strftime("%d.%m"),
            exercises=w.exercises,
            sets=w.sets,
            volume=fmt(from_kg(w.volume_kg, user.unit)),
            unit=user.unit,
        )
        for w in items
    ]
    await message.answer(t("history_title") + "\n" + "\n".join(lines))


# ---------- set yozish ----------
# Eslatma: bu handlerlar ro'yxatning oxirida turishi kerak, aks holda buyruq va menyu
# tugmalaridan oldin matnni "set" deb tutib oladi.

@router.message(Flow.logging, F.text)
async def on_set(message: Message, session: AsyncSession, user: User, t: Translator, state: FSMContext) -> None:
    parsed = parse_set(message.text)
    if parsed is None:
        await message.answer(t("bad_format"))
        return

    workout = await crud.get_active_workout(session, user.id)
    data = await state.get_data()
    exercise = await crud.get_exercise(session, user.id, data.get("exercise_id", 0))
    if not workout or not exercise:
        await state.clear()
        await message.answer(t("no_active"), reply_markup=main_menu(t))
        return

    weight, reps = parsed
    weight_kg = to_kg(weight, user.unit)
    new_set = await crud.add_set(session, workout, exercise, weight_kg, reps)
    await message.answer(
        t(
            "set_saved",
            exercise=_name(exercise, t),
            weight=fmt(weight),
            unit=user.unit,
            reps=reps,
            n=new_set.position,
            orm=fmt(from_kg(epley(weight_kg, reps), user.unit)),
        ),
        reply_markup=logging_kb(t),
    )


@router.message(F.text)
async def fallback(message: Message, session: AsyncSession, user: User, t: Translator) -> None:
    if parse_set(message.text) and await crud.get_active_workout(session, user.id):
        # Bot qayta ishga tushgan bo'lishi mumkin: FSM holati yo'qolgan.
        await message.answer(t("pick_exercise_first"), reply_markup=groups_kb(t))
    else:
        await message.answer(t("fallback"), reply_markup=main_menu(t))
