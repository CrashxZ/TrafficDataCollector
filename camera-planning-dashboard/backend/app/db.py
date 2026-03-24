from collections.abc import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(settings.database_url, future=True, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def run_startup_migrations() -> None:
    statements = [
        "ALTER TABLE samples ADD COLUMN IF NOT EXISTS timing_advance INTEGER",
        "ALTER TABLE samples ADD COLUMN IF NOT EXISTS pci INTEGER",
        "ALTER TABLE samples ADD COLUMN IF NOT EXISTS arfcn INTEGER",
        "ALTER TABLE samples ADD COLUMN IF NOT EXISTS nr_mode VARCHAR(16)",
        "ALTER TABLE samples ADD COLUMN IF NOT EXISTS is_nr_secondary_present BOOLEAN",
    ]
    with engine.begin() as connection:
        for statement in statements:
            connection.execute(text(statement))


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
