import os

import psycopg
import pytest


@pytest.fixture
def connection():
    """Temporary tables hide the real ones, so real data is never touched."""
    url = os.environ.get("DATABASE_URL")
    if not url:
        pytest.skip("DATABASE_URL is not set")
    with psycopg.connect(url, connect_timeout=5) as connection:
        for table in ("opportunity", "application"):
            connection.execute(f"create temp table {table} (like public.{table} including all)")
        yield connection
        connection.rollback()
