"""FastAPI: Mini App / dashboard uchun JSON API va statik sahifalar.

Ishga tushirish:
  - bot bilan birga:  python bot.py   (WEBAPP_URL yoki DEV_USER_ID berilgan bo'lsa)
  - alohida:          uvicorn webapp.server:app --reload --port 8080
"""
import mimetypes
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

import config
from db import crud
from db.models import Exercise, User, WorkoutSet
from db.session import init_db, session_maker
from keyboards.builders import GROUPS
from services import webapp_auth
from services.one_rm import epley
from services.units import from_kg, to_kg

# Windows'da ba'zan .js "text/plain" bo'lib qoladi va brauzer modullarni rad etadi
mimetypes.add_type("text/javascript", ".js")

STATIC_DIR = Path(__file__).resolve().parent / "static"
MAX_SESSION_MINUTES = 240  # unutib qoldirilgan mashg'ulot statistikani buzmasin


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()  # takroran chaqirish xavfsiz
    yield


app = FastAPI(title="Gym Tracker", lifespan=lifespan, docs_url="/docs" if config.DEV_USER_ID else None, redoc_url=None)


@app.middleware("http")
async def no_cache_static(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/static") or request.url.path == "/":
        response.headers["Cache-Control"] = "no-cache"
    return response


# ---------- bog'liqliklar ----------

async def get_session():
    async with session_maker() as session:
        yield session


async def current_user(
    authorization: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> User:
    """Telegram initData bo'yicha (yoki DEV_USER_ID bilan lokal sinovda) foydalanuvchini aniqlaydi."""
    if authorization and authorization.startswith("tma "):
        try:
            tg_user = webapp_auth.validate_init_data(authorization[4:], config.BOT_TOKEN)
        except webapp_auth.InvalidInitData:
            raise HTTPException(status_code=401, detail="unauthorized")
    elif config.DEV_USER_ID:
        tg_user = {"id": config.DEV_USER_ID, "language_code": "uz"}
    else:
        raise HTTPException(status_code=401, detail="unauthorized")

    user, is_new = await crud.get_or_create_user(session, tg_user["id"], tg_user.get("language_code"))
    if is_new:
        await session.commit()
    return user


# ---------- kirish ma'lumotlari ----------

class SetIn(BaseModel):
    exercise_id: int
    weight: float = Field(ge=0, le=1000)
    reps: int = Field(ge=1, le=100)


class ExerciseIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    group: str


class SettingsIn(BaseModel):
    language: str | None = None
    unit: str | None = None


# ---------- yordamchilar ----------

def num(value_kg: float, unit: str) -> float:
    return round(from_kg(value_kg, unit), 1)


def iso(dt: datetime) -> str:
    return crud.aware(dt).isoformat()


def local_day(dt: datetime, tz: int):
    """Foydalanuvchi vaqt zonasidagi sana (tz = UTC'dan daqiqalarda, masalan Toshkent = 300)."""
    return (crud.aware(dt) + timedelta(minutes=tz)).date()


def minutes_of(row: crud.WorkoutRow) -> int:
    if not row.finished_at:
        return 0
    seconds = (crud.aware(row.finished_at) - crud.aware(row.started_at)).total_seconds()
    return min(MAX_SESSION_MINUTES, max(0, int(seconds // 60)))


def exercise_json(ex: Exercise, lang: str) -> dict:
    return {"id": ex.id, "name": ex.display_name(lang), "group": ex.muscle_group, "custom": ex.user_id is not None}


def set_json(s: WorkoutSet, name: str, unit: str) -> dict:
    return {
        "id": s.id,
        "exercise_id": s.exercise_id,
        "exercise": name,
        "weight": num(s.weight_kg, unit),
        "reps": s.reps,
        "position": s.position,
    }


async def active_json(session: AsyncSession, user: User) -> dict | None:
    workout = await crud.get_active_workout(session, user.id)
    if not workout:
        return None
    sets = await crud.workout_sets(session, user.id, workout.id)
    return {
        "id": workout.id,
        "started_at": iso(workout.started_at),
        "sets": [set_json(s, s.exercise.display_name(user.language), user.unit) for s in sets],
    }


# ---------- boshlang'ich yuklash ----------

@app.get("/api/bootstrap")
async def bootstrap(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    exercises = await crud.list_all_exercises(session, user.id)
    return {
        "user": {"language": user.language, "unit": user.unit},
        "exercises": [exercise_json(e, user.language) for e in exercises],
        "active": await active_json(session, user),
    }


# ---------- mashg'ulot yozish ----------

@app.post("/api/workout/start")
async def start_workout(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    if not await crud.get_active_workout(session, user.id):
        await crud.start_workout(session, user.id)
        await session.commit()
    return {"active": await active_json(session, user)}


@app.post("/api/sets")
async def add_set(body: SetIn, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    exercise = await crud.get_exercise(session, user.id, body.exercise_id)
    if not exercise:
        raise HTTPException(status_code=404, detail="exercise not found")
    workout = await crud.get_active_workout(session, user.id) or await crud.start_workout(session, user.id)
    weight_kg = to_kg(body.weight, user.unit)
    new_set = await crud.add_set(session, workout, exercise, weight_kg, body.reps)
    await session.commit()
    return {
        "set": set_json(new_set, exercise.display_name(user.language), user.unit),
        "orm": num(epley(weight_kg, body.reps), user.unit),
    }


@app.delete("/api/sets/last")
async def undo_set(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    workout = await crud.get_active_workout(session, user.id)
    removed = await crud.delete_last_set(session, workout) if workout else None
    if not removed:
        raise HTTPException(status_code=404, detail="nothing to undo")
    payload = set_json(removed, removed.exercise.display_name(user.language), user.unit)
    await session.commit()
    return {"removed": payload}


@app.post("/api/workout/finish")
async def finish_workout(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    workout = await crud.get_active_workout(session, user.id)
    if not workout:
        raise HTTPException(status_code=404, detail="no active workout")
    summary = await crud.finish_workout(session, workout)
    await session.commit()
    if summary is None:
        return {"empty": True}
    return {
        "empty": False,
        "summary": {
            "exercises": summary.exercises,
            "sets": summary.sets,
            "volume": num(summary.volume_kg, user.unit),
            "minutes": min(MAX_SESSION_MINUTES, summary.minutes),
        },
    }


@app.get("/api/last")
async def last_session(
    exercise_id: int, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)
):
    workout = await crud.get_active_workout(session, user.id)
    previous = await crud.last_session_sets(session, user.id, exercise_id, workout.id if workout else 0)
    if not previous:
        return {"last": None}
    started_at, sets = previous
    return {
        "last": {
            "date": iso(started_at),
            "sets": [{"weight": num(s.weight_kg, user.unit), "reps": s.reps} for s in sets],
        }
    }


# ---------- dashboard ----------

@app.get("/api/overview")
async def overview(
    tz: int = Query(0, ge=-840, le=840),
    user: User = Depends(current_user),
    session: AsyncSession = Depends(get_session),
):
    now = datetime.now(timezone.utc)
    today = (now + timedelta(minutes=tz)).date()

    rows = await crud.workout_rows(session, user.id, since=now - timedelta(days=70))
    by_day: dict = {}
    for r in rows:
        slot = by_day.setdefault(local_day(r.started_at, tz), {"workouts": 0, "sets": 0, "volume": 0.0, "minutes": 0})
        slot["workouts"] += 1
        slot["sets"] += r.sets
        slot["volume"] += r.volume_kg
        slot["minutes"] += minutes_of(r)

    empty = {"workouts": 0, "sets": 0, "volume": 0.0, "minutes": 0}

    def day_entry(d) -> dict:
        slot = by_day.get(d, empty)
        return {"date": d.isoformat(), **slot, "volume": num(slot["volume"], user.unit)}

    def period(days: list) -> dict:
        slots = [by_day.get(d, empty) for d in days]
        return {
            "workouts": sum(s["workouts"] for s in slots),
            "sets": sum(s["sets"] for s in slots),
            "volume": num(sum(s["volume"] for s in slots), user.unit),
            "minutes": sum(s["minutes"] for s in slots),
        }

    this_week = [today - timedelta(days=i) for i in range(6, -1, -1)]
    prev_week = [today - timedelta(days=i) for i in range(13, 6, -1)]

    cursor = today if today in by_day else today - timedelta(days=1)
    streak = 0
    while cursor in by_day:
        streak += 1
        cursor -= timedelta(days=1)

    latest = await crud.workout_rows(session, user.id, limit=3)
    groups_map = await crud.workout_groups(session, [r.id for r in latest])
    recent = [
        {
            "id": r.id,
            "date": iso(r.started_at),
            "sets": r.sets,
            "exercises": r.exercises,
            "volume": num(r.volume_kg, user.unit),
            "groups": groups_map.get(r.id, []),
        }
        for r in latest
    ]
    last_workout = None
    if latest:
        details = await crud.workout_exercises(session, latest[0].id)
        last_workout = {
            **recent[0],
            "items": [{"name": ex.display_name(user.language), "sets": n} for ex, n in details],
        }

    total_workouts, total_sets, total_volume = await crud.totals(session, user.id)
    return {
        "week": period(this_week),
        "prev_week": period(prev_week),
        "days": [day_entry(d) for d in this_week],
        "streak": streak,
        "totals": {"workouts": total_workouts, "sets": total_sets, "volume": num(total_volume, user.unit)},
        "last_workout": last_workout,
        "recent": recent,
    }


@app.get("/api/analytics")
async def analytics(
    tz: int = Query(0, ge=-840, le=840),
    user: User = Depends(current_user),
    session: AsyncSession = Depends(get_session),
):
    now = datetime.now(timezone.utc)
    today = (now + timedelta(minutes=tz)).date()

    group_rows = await crud.group_sets(session, user.id, now - timedelta(days=30))
    total_sets = sum(sets for _, sets, _ in group_rows) or 1
    groups = [
        {"group": g, "sets": sets, "volume": num(vol, user.unit), "share": round(sets * 100 / total_sets)}
        for g, sets, vol in group_rows
    ]

    rows = await crud.workout_rows(session, user.id, since=now - timedelta(days=60))
    first_week = (today - timedelta(days=today.weekday())) - timedelta(weeks=7)
    weeks = {first_week + timedelta(weeks=i): {"volume": 0.0, "workouts": 0} for i in range(8)}
    month_workouts = month_sets = month_minutes = 0
    for r in rows:
        day = local_day(r.started_at, tz)
        week = day - timedelta(days=day.weekday())
        if week in weeks:
            weeks[week]["volume"] += r.volume_kg
            weeks[week]["workouts"] += 1
        if (today - day).days < 30:
            month_workouts += 1
            month_sets += r.sets
            month_minutes += minutes_of(r)

    return {
        "groups": groups,
        "weekly": [
            {"week_start": w.isoformat(), "volume": num(v["volume"], user.unit), "workouts": v["workouts"]}
            for w, v in weeks.items()
        ],
        "month": {
            "workouts": month_workouts,
            "sets": month_sets,
            "avg_sets": round(month_sets / month_workouts) if month_workouts else 0,
            "avg_minutes": round(month_minutes / month_workouts) if month_workouts else 0,
        },
    }


# ---------- tarix, rekordlar, o'sish ----------

@app.get("/api/history")
async def history(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    rows = await crud.workout_rows(session, user.id, limit=60)
    groups_map = await crud.workout_groups(session, [r.id for r in rows])
    return {
        "workouts": [
            {
                "id": r.id,
                "date": iso(r.started_at),
                "exercises": r.exercises,
                "sets": r.sets,
                "volume": num(r.volume_kg, user.unit),
                "minutes": minutes_of(r),
                "groups": groups_map.get(r.id, []),
            }
            for r in rows
        ]
    }


@app.get("/api/history/{workout_id}")
async def history_detail(
    workout_id: int, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)
):
    sets = await crud.workout_sets(session, user.id, workout_id)
    if not sets:
        raise HTTPException(status_code=404, detail="not found")
    return {"sets": [set_json(s, s.exercise.display_name(user.language), user.unit) for s in sets]}


@app.get("/api/records")
async def records(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    rows = await crud.records(session, user.id)
    return {
        "records": [
            {
                "exercise_id": r.exercise.id,
                "name": r.exercise.display_name(user.language),
                "group": r.exercise.muscle_group,
                "best": num(r.best_kg, user.unit),
                "orm": num(r.orm_kg, user.unit),
                "sets": r.sets,
                "last_date": iso(r.last_at),
            }
            for r in rows
        ]
    }


@app.get("/api/progress/exercises")
async def progress_exercises(user: User = Depends(current_user), session: AsyncSession = Depends(get_session)):
    exercises = await crud.exercises_with_sets(session, user.id)
    return {"exercises": [exercise_json(e, user.language) for e in exercises]}


@app.get("/api/progress")
async def progress(
    exercise_id: int, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)
):
    points = await crud.progress_points(session, user.id, exercise_id)
    return {
        "points": [
            {
                "date": iso(p.date),
                "best": num(p.best_kg, user.unit),
                "orm": num(p.orm_kg, user.unit),
                "volume": num(p.volume_kg, user.unit),
            }
            for p in points
        ]
    }


# ---------- mashqlar va sozlamalar ----------

@app.post("/api/exercises")
async def create_exercise(
    body: ExerciseIn, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)
):
    name = body.name.strip()
    if not name or body.group not in GROUPS:
        raise HTTPException(status_code=400, detail="bad input")
    exercise = await crud.create_exercise(session, user.id, name, body.group)
    if exercise is None:
        raise HTTPException(status_code=400, detail="limit reached")
    payload = exercise_json(exercise, user.language)
    await session.commit()
    return {"exercise": payload}


@app.post("/api/settings")
async def update_settings(
    body: SettingsIn, user: User = Depends(current_user), session: AsyncSession = Depends(get_session)
):
    if body.language is not None:
        if body.language not in ("uz", "ru", "en"):
            raise HTTPException(status_code=400, detail="bad input")
        user.language = body.language
    if body.unit is not None:
        if body.unit not in ("kg", "lb"):
            raise HTTPException(status_code=400, detail="bad input")
        user.unit = body.unit
    await session.commit()
    return {"user": {"language": user.language, "unit": user.unit}}


# ---------- statik sahifa ----------

@app.get("/health")
async def health():
    return {"ok": True}


@app.get("/")
async def index():
    return FileResponse(STATIC_DIR / "index.html")


app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")