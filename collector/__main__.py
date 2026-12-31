"""Usage: python -m collector [--dry-run]"""

import argparse
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import date

import httpx

from .closed import remove_closed
from .sources import SOURCES, Result, fetcher, unique
from .store import save

HEADERS = {"User-Agent": "feed-reader/1.0"}


def main() -> int:
    parser = argparse.ArgumentParser(prog="collector")
    parser.add_argument("--dry-run", action="store_true", help="show results, save nothing")
    dry_run = parser.parse_args().dry_run
    database_url = os.environ.get("DATABASE_URL", "")
    if not dry_run and not database_url:
        print("DATABASE_URL is not set.", file=sys.stderr)
        return 2

    today = date.today()
    items = []
    failed = False
    with httpx.Client(
        headers=HEADERS, timeout=20, follow_redirects=True
    ) as client, ThreadPoolExecutor() as pool:
        fetch = fetcher(client)
        jobs = {name: pool.submit(collect, fetch, today) for name, collect in SOURCES.items()}
        for name, job in jobs.items():
            try:
                result: Result = job.result()
            except (httpx.HTTPError, ValueError, KeyError, TypeError) as error:
                # One broken source must not stop the others.
                failed = True
                print(f"{name}: FAILED ({type(error).__name__}: {error})", file=sys.stderr)
                continue
            items += result.kept
            skipped = ", ".join(f"{n} {why}" for why, n in result.skipped.most_common())
            print(f"{name}: {len(result.kept)} matched; skipped: {skipped or 'none'}")

    found = list(unique(items))
    if dry_run:
        for item in found:
            print(f"- [{item.type}] {item.title} | {item.deadline} | {item.funding} | {', '.join(item.tags)}")
        print(f"{len(found)} found. Nothing was saved.")
    else:
        added = save(database_url, found)
        print(f"{len(found)} found, {added} new.")
        with httpx.Client(headers=HEADERS, timeout=20) as client:
            removed = remove_closed(client, database_url, {item.url for item in items})
        print(f"{removed} closed Himalayas jobs removed.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
