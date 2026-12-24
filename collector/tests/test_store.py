"""Uses a temporary table, so the real opportunity table is never touched."""

import os
from dataclasses import replace

import psycopg
import pytest

from collector.rules import Opportunity
from collector.sources import unique
from collector.store import insert_new

BERLIN = Opportunity(
    "graduate", "Junior Developer at Acme", "https://example.org/1", "Example", None, None, ("berlin",)
)
PARIS = replace(BERLIN, url="https://example.org/2", tags=("paris",))
REPEAT = replace(BERLIN, url="https://example.org/3")


@pytest.fixture
def connection():
    url = os.environ.get("DATABASE_URL")
    if not url:
        pytest.skip("DATABASE_URL is not set")
    with psycopg.connect(url, connect_timeout=5) as connection:
        # A temporary table hides the real one of the same name.
        connection.execute("create temp table opportunity (like public.opportunity including all)")
        yield connection
        connection.rollback()


def test_one_run_keeps_each_location_once():
    assert list(unique([BERLIN, PARIS, REPEAT])) == [BERLIN, PARIS]


def test_saves_each_location_and_ignores_repeats(connection):
    assert insert_new(connection, [BERLIN, PARIS]) == 2
    assert insert_new(connection, [BERLIN, PARIS, REPEAT]) == 0


def test_an_old_role_advertised_again_is_saved(connection):
    insert_new(connection, [BERLIN])
    connection.execute("update opportunity set created_at = now() - interval '31 days'")
    assert insert_new(connection, [BERLIN]) == 0
    assert insert_new(connection, [REPEAT]) == 1
