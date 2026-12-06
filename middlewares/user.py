from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware
from aiogram.types import TelegramObject
from sqlalchemy.ext.asyncio import async_sessionmaker

from db import crud
from services.i18n import Translator


class UserMiddleware(BaseMiddleware):
    """Har so'rovga: DB sessiya, foydalanuvchi, tarjimon (t) va is_new belgisini beradi.

    Handler muvaffaqiyatli tugasa commit qilinadi, xato bo'lsa rollback (sessiya yopilganda).
    """

    def __init__(self, session_maker: async_sessionmaker):
        self.session_maker = session_maker

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        tg_user = data.get("event_from_user")
        if tg_user is None or tg_user.is_bot:
            return await handler(event, data)

        async with self.session_maker() as session:
            user, is_new = await crud.get_or_create_user(session, tg_user.id, tg_user.language_code)
            data.update(session=session, user=user, is_new=is_new, t=Translator(user.language))
            result = await handler(event, data)
            await session.commit()
            return result
