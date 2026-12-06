from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db.models import Exercise

# (key, muscle_group, name_uz, name_ru, name_en)
SEED: list[tuple[str, str, str, str, str]] = [
    # Ko'krak
    ("bench_press", "chest", "Yotib shtanga siqish", "Жим лёжа", "Bench press"),
    ("incline_db_press", "chest", "Qiya skameykada gantel siqish", "Жим гантелей на наклонной", "Incline dumbbell press"),
    ("dumbbell_fly", "chest", "Gantel yoyish", "Разводка гантелей", "Dumbbell fly"),
    ("cable_crossover", "chest", "Blokda kross-over", "Кроссовер", "Cable crossover"),
    ("dips", "chest", "Brusyada otjimaniya", "Отжимания на брусьях", "Dips"),
    ("push_up", "chest", "Otjimaniya", "Отжимания", "Push-up"),
    # Orqa
    ("deadlift", "back", "Stanovaya tyaga", "Становая тяга", "Deadlift"),
    ("pull_up", "back", "Turnikda tortilish", "Подтягивания", "Pull-up"),
    ("barbell_row", "back", "Shtangani egilib tortish", "Тяга штанги в наклоне", "Barbell row"),
    ("lat_pulldown", "back", "Yuqori blokni tortish", "Тяга верхнего блока", "Lat pulldown"),
    ("seated_cable_row", "back", "Pastki blokni tortish", "Тяга нижнего блока", "Seated cable row"),
    ("dumbbell_row", "back", "Gantelni egilib tortish", "Тяга гантели в наклоне", "Dumbbell row"),
    # Yelka
    ("overhead_press", "shoulders", "Tik turib shtanga siqish", "Жим стоя", "Overhead press"),
    ("arnold_press", "shoulders", "Arnold press", "Жим Арнольда", "Arnold press"),
    ("lateral_raise", "shoulders", "Gantelni yonga ko'tarish", "Махи гантелями в стороны", "Lateral raise"),
    ("face_pull", "shoulders", "Blokni yuzga tortish", "Тяга к лицу", "Face pull"),
    ("rear_delt_fly", "shoulders", "Orqa delta yoyish", "Разводка в наклоне", "Rear delt fly"),
    # Qo'l
    ("biceps_curl", "arms", "Biseps uchun ko'tarish", "Подъём на бицепс", "Biceps curl"),
    ("hammer_curl", "arms", "Bolg'a (hammer) ko'tarish", "Молотковые сгибания", "Hammer curl"),
    ("preacher_curl", "arms", "Skott skameykasida biseps", "Сгибания на скамье Скотта", "Preacher curl"),
    ("triceps_pushdown", "arms", "Blokda triseps yozish", "Разгибания на блоке", "Triceps pushdown"),
    ("skull_crusher", "arms", "Frantsuz siqish", "Французский жим", "Skull crusher"),
    # Oyoq
    ("squat", "legs", "Shtanga bilan o'tirib turish", "Приседания со штангой", "Squat"),
    ("leg_press", "legs", "Oyoq pressi", "Жим ногами", "Leg press"),
    ("romanian_deadlift", "legs", "Rumin tortishi", "Румынская тяга", "Romanian deadlift"),
    ("lunge", "legs", "Lanj (qadam tashlab o'tirish)", "Выпады", "Lunge"),
    ("leg_extension", "legs", "Oyoqni yozish", "Разгибания ног", "Leg extension"),
    ("leg_curl", "legs", "Oyoqni bukish", "Сгибания ног", "Leg curl"),
    ("calf_raise", "legs", "Boldirga ko'tarilish", "Подъём на носки", "Calf raise"),
    # Press
    ("crunch", "abs", "Qorin burishtirish", "Скручивания", "Crunch"),
    ("hanging_leg_raise", "abs", "Osilib oyoq ko'tarish", "Подъём ног в висе", "Hanging leg raise"),
    ("cable_crunch", "abs", "Blokda qorin burishtirish", "Скручивания на блоке", "Cable crunch"),
]


async def seed_exercises(session: AsyncSession) -> None:
    """Idempotent: faqat bazada yo'q `key`larni qo'shadi."""
    existing = set((await session.scalars(select(Exercise.key).where(Exercise.user_id.is_(None)))).all())
    for key, group, uz, ru, en in SEED:
        if key not in existing:
            session.add(Exercise(key=key, muscle_group=group, name_uz=uz, name_ru=ru, name_en=en))
