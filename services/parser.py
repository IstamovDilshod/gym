import re

# "80x8", "80 x 8", "80*8", "62.5 10", "62,5х10" (kirill х), "80×8"
_SET_RE = re.compile(r"^\s*(\d+(?:[.,]\d+)?)\s*(?:[xх×*]|\s)\s*(\d{1,3})\s*$", re.IGNORECASE)

MAX_WEIGHT = 1000.0
MAX_REPS = 100


def parse_set(text: str) -> tuple[float, int] | None:
    """Matndan (og'irlik, takrorlash) ni ajratadi. Noto'g'ri bo'lsa None.

    Og'irlik 0 bo'lishi mumkin (tana vazni bilan mashqlar, masalan 0x10).
    """
    match = _SET_RE.match(text or "")
    if not match:
        return None
    weight = float(match.group(1).replace(",", "."))
    reps = int(match.group(2))
    if not (0 <= weight <= MAX_WEIGHT) or not (1 <= reps <= MAX_REPS):
        return None
    return weight, reps
