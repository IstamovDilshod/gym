from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models import Exercise, User, Workout, WorkoutSet, utcnow
from services.i18n import pick_lang


def aware(dt: datetime) -> datetime:
    """SQLite timezone'siz qaytaradi; UTC deb qabul qilamiz."""
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@dataclass
class WorkoutSummary:
    workout_id: int
    started_at: datetime
    exercises: int
    sets: int
    volume_kg: float
    minutes: int = 0


@dataclass
class ProgressPoint:
    date: datetime
    best_kg: float  # shu mashg'ulotdagi eng og'ir set
    orm_kg: float  # shu mashg'ulotdagi eng yaxshi taxminiy 1RM (Epley)
    volume_kg: float


@dataclass
class WorkoutRow:
    id: int
    started_at: datetime
    finished_at: datetime | None
    exercises: int
    sets: int
    volume_kg: float


@dataclass
class RecordRow:
    exercise: Exercise
    best_kg: float
    orm_kg: float
    sets: int
    last_at: datetime


MAX_CUSTOM_EXERCISES = 50


# ---------- foydalanuvchi ----------

async def get_or_create_user(session: AsyncSession, telegram_id: int, language_code: str | None) -> tuple[User, bool]:
    user = await session.scalar(select(User).where(User.telegram_id == telegram_id))
    if user:
        return user, False
    user = User(telegram_id=telegram_id, language=pick_lang(language_code))
    session.add(user)
    await session.flush()
    return user, True


# ---------- mashqlar ----------

async def list_exercises(session: AsyncSession, user_id: int, group: str) -> list[Exercise]:
    stmt = (
        select(Exercise)
        .where(
            Exercise.muscle_group == group,
            Exercise.is_hidden.is_(False),
            or_(Exercise.user_id.is_(None), Exercise.user_id == user_id),
        )
        .order_by(Exercise.id)
    )
    return list((await session.scalars(stmt)).all())


async def get_exercise(session: AsyncSession, user_id: int, exercise_id: int) -> Exercise | None:
    """Faqat umumiy yoki shu foydalanuvchining mashqi."""
    return await session.scalar(
        select(Exercise).where(
            Exercise.id == exercise_id,
            or_(Exercise.user_id.is_(None), Exercise.user_id == user_id),
        )
    )


# ---------- mashg'ulot ----------

async def get_active_workout(session: AsyncSession, user_id: int) -> Workout | None:
    return await session.scalar(
        select(Workout)
        .where(Workout.user_id == user_id, Workout.finished_at.is_(None))
        .order_by(Workout.started_at.desc())
        .limit(1)
    )


async def start_workout(session: AsyncSession, user_id: int) -> Workout:
    workout = Workout(user_id=user_id)
    session.add(workout)
    await session.flush()
    return workout


async def add_set(session: AsyncSession, workout: Workout, exercise: Exercise, weight_kg: float, reps: int) -> WorkoutSet:
    count = await session.scalar(
        select(func.count()).select_from(WorkoutSet).where(
            WorkoutSet.workout_id == workout.id, WorkoutSet.exercise_id == exercise.id
        )
    )
    new_set = WorkoutSet(
        workout_id=workout.id, exercise_id=exercise.id, weight_kg=weight_kg, reps=reps, position=(count or 0) + 1
    )
    session.add(new_set)
    await session.flush()
    return new_set


async def delete_last_set(session: AsyncSession, workout: Workout) -> WorkoutSet | None:
    last = await session.scalar(
        select(WorkoutSet).where(WorkoutSet.workout_id == workout.id).order_by(WorkoutSet.id.desc()).limit(1)
    )
    if last:
        await session.delete(last)  # yuklangan maydonlar (exercise) keyin ham o'qiladi
    return last


async def last_session_sets(
    session: AsyncSession, user_id: int, exercise_id: int, current_workout_id: int
) -> tuple[datetime, list[WorkoutSet]] | None:
    """Shu mashqning oldingi mashg'ulotdagi setlari (taqqoslash uchun)."""
    row = (
        await session.execute(
            select(Workout.id, Workout.started_at)
            .join(WorkoutSet, WorkoutSet.workout_id == Workout.id)
            .where(
                Workout.user_id == user_id,
                Workout.id != current_workout_id,
                WorkoutSet.exercise_id == exercise_id,
            )
            .order_by(Workout.started_at.desc())
            .limit(1)
        )
    ).first()
    if not row:
        return None
    sets = (
        await session.scalars(
            select(WorkoutSet)
            .where(WorkoutSet.workout_id == row.id, WorkoutSet.exercise_id == exercise_id)
            .order_by(WorkoutSet.position)
        )
    ).all()
    return row.started_at, list(sets)


async def _summary(session: AsyncSession, workout: Workout) -> WorkoutSummary:
    exercises, sets, volume = (
        await session.execute(
            select(
                func.count(func.distinct(WorkoutSet.exercise_id)),
                func.count(WorkoutSet.id),
                func.coalesce(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps), 0.0),
            ).where(WorkoutSet.workout_id == workout.id)
        )
    ).one()
    end = aware(workout.finished_at or utcnow())
    minutes = max(0, int((end - aware(workout.started_at)).total_seconds() // 60))
    return WorkoutSummary(workout.id, workout.started_at, exercises, sets, float(volume), minutes)


async def finish_workout(session: AsyncSession, workout: Workout) -> WorkoutSummary | None:
    """Tugatadi. Setsiz mashg'ulot o'chiriladi va None qaytadi."""
    workout.finished_at = utcnow()
    summary = await _summary(session, workout)
    if summary.sets == 0:
        await session.delete(workout)
        return None
    return summary


async def recent_workouts(session: AsyncSession, user_id: int, limit: int = 5) -> list[WorkoutSummary]:
    rows = (
        await session.execute(
            select(
                Workout.id,
                Workout.started_at,
                func.count(func.distinct(WorkoutSet.exercise_id)),
                func.count(WorkoutSet.id),
                func.coalesce(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps), 0.0),
            )
            .join(WorkoutSet, WorkoutSet.workout_id == Workout.id)
            .where(Workout.user_id == user_id, Workout.finished_at.is_not(None))
            .group_by(Workout.id, Workout.started_at)
            .order_by(Workout.started_at.desc())
            .limit(limit)
        )
    ).all()
    return [WorkoutSummary(r[0], r[1], r[2], r[3], float(r[4])) for r in rows]


# ---------- Mini App uchun qo'shimchalar ----------

async def list_all_exercises(session: AsyncSession, user_id: int) -> list[Exercise]:
    stmt = (
        select(Exercise)
        .where(Exercise.is_hidden.is_(False), or_(Exercise.user_id.is_(None), Exercise.user_id == user_id))
        .order_by(Exercise.id)
    )
    return list((await session.scalars(stmt)).all())


async def create_exercise(session: AsyncSession, user_id: int, name: str, group: str) -> Exercise | None:
    """Shaxsiy mashq. Limitdan oshsa None."""
    count = await session.scalar(select(func.count()).select_from(Exercise).where(Exercise.user_id == user_id))
    if (count or 0) >= MAX_CUSTOM_EXERCISES:
        return None
    exercise = Exercise(user_id=user_id, name=name, muscle_group=group)
    session.add(exercise)
    await session.flush()
    return exercise


async def workout_sets(session: AsyncSession, user_id: int, workout_id: int) -> list[WorkoutSet]:
    """Mashg'ulot setlari (faqat shu foydalanuvchiniki)."""
    stmt = (
        select(WorkoutSet)
        .join(Workout, Workout.id == WorkoutSet.workout_id)
        .where(WorkoutSet.workout_id == workout_id, Workout.user_id == user_id)
        .order_by(WorkoutSet.id)
    )
    return list((await session.scalars(stmt)).all())


async def exercises_with_sets(session: AsyncSession, user_id: int) -> list[Exercise]:
    """Foydalanuvchi kamida bitta set yozgan mashqlar (o'sish grafigi uchun)."""
    used = (
        select(WorkoutSet.exercise_id)
        .join(Workout, Workout.id == WorkoutSet.workout_id)
        .where(Workout.user_id == user_id)
    )
    stmt = select(Exercise).where(Exercise.id.in_(used)).order_by(Exercise.muscle_group, Exercise.id)
    return list((await session.scalars(stmt)).all())


async def progress_points(session: AsyncSession, user_id: int, exercise_id: int) -> list[ProgressPoint]:
    """Mashg'ulot bo'yicha: eng og'ir set, eng yaxshi 1RM va hajm (vaqt tartibida)."""
    orm = case(
        (WorkoutSet.reps <= 1, WorkoutSet.weight_kg),
        else_=WorkoutSet.weight_kg * (1 + WorkoutSet.reps / 30.0),
    )
    rows = (
        await session.execute(
            select(
                Workout.started_at,
                func.max(WorkoutSet.weight_kg),
                func.max(orm),
                func.sum(WorkoutSet.weight_kg * WorkoutSet.reps),
            )
            .join(WorkoutSet, WorkoutSet.workout_id == Workout.id)
            .where(Workout.user_id == user_id, WorkoutSet.exercise_id == exercise_id)
            .group_by(Workout.id, Workout.started_at)
            .order_by(Workout.started_at)
        )
    ).all()
    return [ProgressPoint(r[0], float(r[1]), float(r[2]), float(r[3])) for r in rows]


# ---------- Dashboard uchun statistika ----------

async def workout_rows(
    session: AsyncSession, user_id: int, since: datetime | None = None, limit: int | None = None
) -> list[WorkoutRow]:
    """Tugallangan mashg'ulotlar (yangisi birinchi), har biri uchun mashq/set/hajm."""
    stmt = (
        select(
            Workout.id,
            Workout.started_at,
            Workout.finished_at,
            func.count(func.distinct(WorkoutSet.exercise_id)),
            func.count(WorkoutSet.id),
            func.coalesce(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps), 0.0),
        )
        .join(WorkoutSet, WorkoutSet.workout_id == Workout.id)
        .where(Workout.user_id == user_id, Workout.finished_at.is_not(None))
        .group_by(Workout.id, Workout.started_at, Workout.finished_at)
        .order_by(Workout.started_at.desc())
    )
    if since is not None:
        stmt = stmt.where(Workout.started_at >= since)
    if limit is not None:
        stmt = stmt.limit(limit)
    rows = (await session.execute(stmt)).all()
    return [WorkoutRow(r[0], r[1], r[2], r[3], r[4], float(r[5])) for r in rows]


async def workout_groups(session: AsyncSession, workout_ids: list[int]) -> dict[int, list[str]]:
    """Har bir mashg'ulotda qaysi mushak guruhlari ishlangan."""
    if not workout_ids:
        return {}
    rows = (
        await session.execute(
            select(WorkoutSet.workout_id, Exercise.muscle_group)
            .join(Exercise, Exercise.id == WorkoutSet.exercise_id)
            .where(WorkoutSet.workout_id.in_(workout_ids))
            .distinct()
        )
    ).all()
    result: dict[int, list[str]] = {}
    for workout_id, group in rows:
        result.setdefault(workout_id, []).append(group)
    return result


async def workout_exercises(session: AsyncSession, workout_id: int) -> list[tuple[Exercise, int]]:
    """Mashg'ulotdagi mashqlar va ularning setlar soni."""
    rows = (
        await session.execute(
            select(Exercise, func.count(WorkoutSet.id))
            .join(WorkoutSet, WorkoutSet.exercise_id == Exercise.id)
            .where(WorkoutSet.workout_id == workout_id)
            .group_by(Exercise.id)
            .order_by(func.min(WorkoutSet.id))
        )
    ).all()
    return [(r[0], r[1]) for r in rows]


async def totals(session: AsyncSession, user_id: int) -> tuple[int, int, float]:
    """Hamma vaqt bo'yicha: tugallangan mashg'ulotlar, setlar, hajm (kg)."""
    row = (
        await session.execute(
            select(
                func.count(func.distinct(Workout.id)),
                func.count(WorkoutSet.id),
                func.coalesce(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps), 0.0),
            )
            .select_from(Workout)
            .join(WorkoutSet, WorkoutSet.workout_id == Workout.id)
            .where(Workout.user_id == user_id, Workout.finished_at.is_not(None))
        )
    ).one()
    return int(row[0]), int(row[1]), float(row[2])


async def group_sets(session: AsyncSession, user_id: int, since: datetime) -> list[tuple[str, int, float]]:
    """Mushak guruhlari bo'yicha setlar soni va hajm (so'nggi davr)."""
    rows = (
        await session.execute(
            select(
                Exercise.muscle_group,
                func.count(WorkoutSet.id),
                func.coalesce(func.sum(WorkoutSet.weight_kg * WorkoutSet.reps), 0.0),
            )
            .join(WorkoutSet, WorkoutSet.exercise_id == Exercise.id)
            .join(Workout, Workout.id == WorkoutSet.workout_id)
            .where(Workout.user_id == user_id, Workout.started_at >= since)
            .group_by(Exercise.muscle_group)
            .order_by(func.count(WorkoutSet.id).desc())
        )
    ).all()
    return [(r[0], int(r[1]), float(r[2])) for r in rows]


async def records(session: AsyncSession, user_id: int, limit: int = 30) -> list[RecordRow]:
    """Har bir mashq bo'yicha shaxsiy rekord (eng og'ir set va eng yaxshi 1RM)."""
    orm = case(
        (WorkoutSet.reps <= 1, WorkoutSet.weight_kg),
        else_=WorkoutSet.weight_kg * (1 + WorkoutSet.reps / 30.0),
    )
    best_orm = func.max(orm)
    rows = (
        await session.execute(
            select(
                Exercise,
                func.max(WorkoutSet.weight_kg),
                best_orm,
                func.count(WorkoutSet.id),
                func.max(Workout.started_at),
            )
            .join(WorkoutSet, WorkoutSet.exercise_id == Exercise.id)
            .join(Workout, Workout.id == WorkoutSet.workout_id)
            .where(Workout.user_id == user_id)
            .group_by(Exercise.id)
            .order_by(best_orm.desc())
            .limit(limit)
        )
    ).all()
    return [RecordRow(r[0], float(r[1]), float(r[2]), int(r[3]), r[4]) for r in rows]