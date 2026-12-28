"""Removes Himalayas jobs that have closed, as its API terms ask."""

import random
import time

import httpx
import psycopg

SITE = "https://himalayas.app/"
MAX_CHECKS = 100

SAVED = """
select url from opportunity
where source = 'Himalayas' and type = 'graduate' and starts_with(url, %(site)s)
  and not exists (select 1 from application where opportunity_id = opportunity.id)
"""
DELETE = """
delete from opportunity
where url = any(%(urls)s) and source = 'Himalayas'
  and not exists (select 1 from application where opportunity_id = opportunity.id)
"""


def find_closed(client: httpx.Client, urls: list[str]) -> list[str]:
    """Return only jobs Himalayas confirms are closed (410). Any doubt keeps the job."""
    closed = []
    # A random sample, so every job is checked eventually without a long run.
    for url in random.sample(urls, min(len(urls), MAX_CHECKS)):
        try:
            response = client.get(url.replace(SITE, f"{SITE}jobs/api/", 1))
        except httpx.HTTPError:
            continue
        if response.status_code == 429:
            break  # Asked to slow down: try again next run.
        if response.status_code == 410:
            closed.append(url)
        time.sleep(1)
    return closed


def remove_closed(client: httpx.Client, database_url: str, still_listed: set[str]) -> int:
    """Delete closed jobs, except any being tracked. Returns how many were deleted."""
    with psycopg.connect(database_url, connect_timeout=10) as connection:
        saved = [url for (url,) in connection.execute(SAVED, {"site": SITE})]
    closed = find_closed(client, [url for url in saved if url not in still_listed])
    if not closed:
        return 0
    with psycopg.connect(database_url, connect_timeout=10) as connection:
        return connection.execute(DELETE, {"urls": closed}).rowcount
