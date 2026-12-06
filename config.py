import os

from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN: str = os.getenv("BOT_TOKEN", "")
# Lokal: sqlite+aiosqlite:///gym.db   |   Ishlab chiqarish: postgresql+asyncpg://user:pass@host/db
DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///gym.db")

# Mini App: HTTPS manzil (Telegram faqat https qabul qiladi). Bo'sh bo'lsa Mini App o'chiq.
WEBAPP_URL: str = os.getenv("WEBAPP_URL", "").strip().rstrip("/")
PORT: int = int(os.getenv("PORT", "8080"))

# Lokal sinov (Telegramsiz, oddiy brauzerda): shu Telegram ID bilan kirgan deb hisoblanadi.
# Faqat o'zingizning kompyuteringizda ishlating, serverda BO'SH qoldiring!
DEV_USER_ID: int | None = int(os.getenv("DEV_USER_ID", "0")) or None