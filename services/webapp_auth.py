"""Telegram Mini App `initData` imzosini tekshirish.

Hujjat: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
"""
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

MAX_AGE_SECONDS = 24 * 60 * 60


class InvalidInitData(Exception):
    pass


def validate_init_data(
    init_data: str, bot_token: str, max_age: int = MAX_AGE_SECONDS, now: float | None = None
) -> dict:
    """initData to'g'ri va yangi bo'lsa, Telegram foydalanuvchisini (dict) qaytaradi."""
    if not init_data or not bot_token:
        raise InvalidInitData("empty")

    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", None)
    if not received_hash:
        raise InvalidInitData("no hash")

    data_check_string = "\n".join(f"{key}={value}" for key, value in sorted(pairs.items()))
    secret_key = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    expected = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, received_hash):
        raise InvalidInitData("bad signature")

    try:
        auth_date = int(pairs.get("auth_date", "0"))
    except ValueError:
        raise InvalidInitData("bad auth_date")
    if (now if now is not None else time.time()) - auth_date > max_age:
        raise InvalidInitData("expired")

    try:
        user = json.loads(pairs["user"])
        if not isinstance(user.get("id"), int):
            raise ValueError
    except (KeyError, ValueError, TypeError):
        raise InvalidInitData("no user")
    return user