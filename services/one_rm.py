def epley(weight: float, reps: int) -> float:
    """Taxminiy 1RM (Epley): w * (1 + r / 30). Bir takrorlashda og'irlikning o'zi."""
    if reps <= 1:
        return weight
    return weight * (1 + reps / 30)
