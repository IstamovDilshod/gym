KG_PER_LB = 0.45359237


def to_kg(value: float, unit: str) -> float:
    """Foydalanuvchi kiritgan qiymatni bazada saqlash uchun kg'ga o'giradi."""
    return value * KG_PER_LB if unit == "lb" else value


def from_kg(value_kg: float, unit: str) -> float:
    return value_kg / KG_PER_LB if unit == "lb" else value_kg


def fmt(value: float) -> str:
    """1 xona aniqlikda, ortiqcha nolsiz: 80.0 -> '80', 62.5 -> '62.5'."""
    text = f"{value:.1f}"
    return text[:-2] if text.endswith(".0") else text
