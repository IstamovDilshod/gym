import asyncio
import logging
from contextlib import contextmanager

import uvicorn

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import BotCommand, MenuButtonWebApp, WebAppInfo

import config
from db.session import init_db, session_maker
from handlers import start, workout
from middlewares.user import UserMiddleware
from services.i18n import LANGS
from webapp.server import app as web_app

COMMANDS = ("app", "workout", "history", "undo", "unit", "language", "help")

COMMAND_DESCRIPTIONS = {
    "uz": {"app": "Ilovani ochish", "workout": "Mashg'ulotni boshlash", "history": "Oxirgi mashg'ulotlar", "undo": "Oxirgi setni o'chirish",
           "unit": "kg / lb", "language": "Tilni o'zgartirish", "help": "Yordam"},
    "ru": {"app": "Открыть приложение", "workout": "Начать тренировку", "history": "Последние тренировки", "undo": "Удалить последний подход",
           "unit": "кг / фунты", "language": "Сменить язык", "help": "Помощь"},
    "en": {"app": "Open the app", "workout": "Start a workout", "history": "Recent workouts", "undo": "Remove the last set",
           "unit": "kg / lb", "language": "Change language", "help": "Help"},
}


async def set_commands(bot: Bot) -> None:
    for lang in LANGS:
        commands = [BotCommand(command=name, description=COMMAND_DESCRIPTIONS[lang][name]) for name in COMMANDS]
        await bot.set_my_commands(commands, language_code=lang)
    # Boshqa tillardagi foydalanuvchilar uchun standart (ingliz) ro'yxat
    await bot.set_my_commands(
        [BotCommand(command=name, description=COMMAND_DESCRIPTIONS["en"][name]) for name in COMMANDS]
    )


class WebServer(uvicorn.Server):
    """Bot bilan bir jarayonda ishlaydi: signal'larni (Ctrl+C) aiogram o'zi boshqaradi."""

    @contextmanager
    def capture_signals(self):  # yangi uvicorn
        yield

    def install_signal_handlers(self) -> None:  # eski uvicorn
        pass


async def main() -> None:
    logging.basicConfig(level=logging.INFO)
    if not config.BOT_TOKEN:
        raise SystemExit("BOT_TOKEN topilmadi. .env faylini yarating (.env.example'ga qarang).")

    await init_db()

    bot = Bot(config.BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher(storage=MemoryStorage())  # ishlab chiqarishda RedisStorage tavsiya etiladi

    middleware = UserMiddleware(session_maker)
    dp.message.outer_middleware(middleware)
    dp.callback_query.outer_middleware(middleware)

    # Tartib muhim: start (buyruqlar) -> workout (buyruqlar, tugmalar, set, fallback)
    dp.include_router(start.router)
    dp.include_router(workout.router)

    await set_commands(bot)

    web_server = web_task = None
    if config.WEBAPP_URL or config.DEV_USER_ID:
        web_server = WebServer(uvicorn.Config(web_app, host="0.0.0.0", port=config.PORT, log_level="warning"))
        web_task = asyncio.create_task(web_server.serve())
        logging.info("Dashboard: http://localhost:%s", config.PORT)
    if config.WEBAPP_URL:
        # Matn kiritish maydoni yonidagi "Open" tugmasi shu yerdan chiqadi
        await bot.set_chat_menu_button(
            menu_button=MenuButtonWebApp(text="🏋️ App", web_app=WebAppInfo(url=config.WEBAPP_URL))
        )
    else:
        logging.warning("WEBAPP_URL berilmagan: Telegramdagi Open tugmasi o'chiq.")

    try:
        await dp.start_polling(bot)
    finally:
        if web_server and web_task:
            web_server.should_exit = True
            await web_task


if __name__ == "__main__":
    asyncio.run(main())