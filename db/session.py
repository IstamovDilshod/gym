from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

import config
from db.models import Base
from db.seed_exercises import seed_exercises

engine = create_async_engine(config.DATABASE_URL, echo=False)
session_maker = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def init_db() -> None:
    """Jadvallarni yaratadi va namuna mashqlarni yuklaydi (qayta ishga tushirishda xavfsiz)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with session_maker() as session:
        await seed_exercises(session)
        await session.commit()
