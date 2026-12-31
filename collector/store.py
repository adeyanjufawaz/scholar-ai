"""Saves new opportunities. It only inserts: existing rows are never changed."""

import psycopg

from .rules import Opportunity

# The same role in the same place counts as a repeat for 30 days. After that, a new
# link is treated as a fresh advert.
INSERT = """
insert into opportunity (type, title, url, source, deadline, funding, tags)
select %(type)s::opportunity_type, %(title)s, %(url)s, %(source)s,
       %(deadline)s::date, %(funding)s::text, %(tags)s::text[]
where not exists (
  select 1 from opportunity
  where type = %(type)s::opportunity_type and lower(title) = lower(%(title)s)
    and tags = %(tags)s::text[] and created_at > now() - interval '30 days'
)
on conflict (url) do nothing
"""


def save(database_url: str, items: list[Opportunity]) -> int:
    with psycopg.connect(database_url, connect_timeout=10) as connection:
        return insert_new(connection, items)


def insert_new(connection: psycopg.Connection, items: list[Opportunity]) -> int:
    added = 0
    for item in items:
        values = {**vars(item), "tags": list(item.tags)}
        added += connection.execute(INSERT, values).rowcount
    return added
