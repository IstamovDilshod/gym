import os

_db = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./gym.db")

# Render postgres:// yoki postgresql:// beradi, asyncpg uchun o'giramiz
if _db.startswith("postgres://"):
    _db = _db.replace("postgres://", "postgresql+asyncpg://", 1)
elif _db.startswith("postgresql://"):
    _db = _db.replace("postgresql://", "postgresql+asyncpg://", 1)

DATABASE_URL = _db