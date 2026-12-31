"""Reads the approved feeds and APIs. Add a source only if its rules permit it."""

import json
import time
from collections import Counter
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from datetime import date

import feedparser
import httpx

from .rules import (
    Entry,
    Opportunity,
    Skip,
    graduate_role,
    plain_text,
    remote_tags,
    scholarship,
)

MAX_BYTES = 20_000_000
MAX_SECONDS = 60
Fetch = Callable[[str], bytes]


@dataclass
class Result:
    kept: list[Opportunity] = field(default_factory=list)
    skipped: Counter[str] = field(default_factory=Counter)

    def add(self, build: Callable[[], Opportunity]) -> None:
        try:
            self.kept.append(build())
        except Skip as reason:
            self.skipped[str(reason)] += 1
        except (KeyError, TypeError, ValueError, AttributeError):
            # One malformed item must not lose the rest of the source.
            self.skipped["malformed"] += 1


def fetcher(client: httpx.Client) -> Fetch:
    def fetch(url: str) -> bytes:
        started = time.monotonic()
        with client.stream("GET", url) as response:
            response.raise_for_status()
            body = bytearray()
            for chunk in response.iter_bytes():
                body += chunk
                if len(body) > MAX_BYTES or time.monotonic() - started > MAX_SECONDS:
                    raise ValueError("response is too large or too slow")
        return bytes(body)

    return fetch


def read_feed(fetch: Fetch, url: str) -> list[Entry]:
    feed = feedparser.parse(fetch(url))
    if not feed.entries:
        raise ValueError("no entries: the feed may have moved")
    return [
        Entry(
            title=plain_text(item.get("title")),
            url=item.get("link", ""),
            text=plain_text(
                " ".join([item.get("summary", ""), *(c.value for c in item.get("content", []))])
            ),
            categories=tuple(plain_text(tag.term) for tag in item.get("tags", []) if tag.term),
        )
        for item in feed.entries
    ]


def scholarship_feed(name: str, domain: str, url: str) -> Callable[[Fetch, date], Result]:
    def collect(fetch: Fetch, today: date) -> Result:
        result = Result()
        for entry in read_feed(fetch, url):
            result.add(lambda: scholarship(entry, name, domain, today))
        return result

    return collect


def read_items(fetch: Fetch, url: str, key: str) -> list[dict]:
    items = json.loads(fetch(url))[key]
    if not isinstance(items, list):
        raise ValueError(f"{key} is not a list")
    return items


# Each Arbeitnow API can list jobs from its sister sites.
ARBEITNOW_SITES = tuple(f"arbeitnow.{end}" for end in ("com", "co.uk", "fr", "ch", "nl"))


def arbeitnow(name: str, domain: str, pages: int = 3) -> Callable[[Fetch, date], Result]:
    def build(job: dict) -> Opportunity:
        return graduate_role(
            Entry(plain_text(job["title"]), job["url"]),
            plain_text(job.get("company_name")),
            name,
            ARBEITNOW_SITES,
            [plain_text(job.get("location")), "remote" if job.get("remote") else ""],
        )

    def collect(fetch: Fetch, today: date) -> Result:
        result = Result()
        for page in range(1, pages + 1):
            jobs = read_items(fetch, f"https://www.{domain}/api/job-board-api?page={page}", "data")
            if not jobs:
                if page == 1:
                    raise ValueError("no jobs: the API may have changed")
                break
            for job in jobs:
                result.add(lambda: build(job))
            time.sleep(1)
        return result

    return collect


HIMALAYAS_SEARCHES = ("software", "developer", "data", "it%20support", "cybersecurity")


def himalayas(fetch: Fetch, today: date) -> Result:
    def build(job: dict) -> Opportunity:
        if job.get("employmentType") in ("Intern", "Volunteer"):
            raise Skip("internship or non-tech role")
        # expiryDate is when the listing closes, not a stated application deadline.
        if job.get("expiryDate") and date.fromtimestamp(int(job["expiryDate"])) < today:
            raise Skip("listing expired")
        return graduate_role(
            Entry(plain_text(job["title"]), job["guid"]),
            plain_text(job.get("companyName")),
            "Himalayas",
            "himalayas.app",
            remote_tags([plain_text(c) for c in job.get("locationRestrictions") or []]),
            entry_level=job.get("seniority") == ["Entry-level"],
        )

    result = Result()
    total = 0
    # Jobs open to Nigeria are rare in the general results, so search for them first.
    searches = [f"country=NG&q={query}" for query in HIMALAYAS_SEARCHES]
    searches += [f"q={query}" for query in HIMALAYAS_SEARCHES]
    for search in searches:
        for page in range(1, 4):
            jobs = read_items(
                fetch,
                "https://himalayas.app/jobs/api/search?seniority=Entry-level&ai_training=hide"
                f"&sort=recent&{search}&page={page}",
                "jobs",
            )
            total += len(jobs)
            for job in jobs:
                result.add(lambda: build(job))
            time.sleep(1)
            if not jobs:
                break
    if not total:
        raise ValueError("no jobs: the API may have changed")
    return result


SOURCES: dict[str, Callable[[Fetch, date], Result]] = {
    "Scholarship Region": scholarship_feed(
        "Scholarship Region",
        "scholarshipregion.com",
        "https://www.scholarshipregion.com/category/masters-scholarships/feed/",
    ),
    "Scholars4Dev": scholarship_feed(
        "Scholars4Dev",
        "scholars4dev.com",
        "https://www.scholars4dev.com/category/level-of-study/masters-scholarships/feed/",
    ),
    "Opportunities For Africans": scholarship_feed(
        "Opportunities For Africans",
        "opportunitiesforafricans.com",
        "https://www.opportunitiesforafricans.com/category/scholarships/feed/",
    ),
    "Arbeitnow": arbeitnow("Arbeitnow", "arbeitnow.com"),
    "Arbeitnow UK": arbeitnow("Arbeitnow UK", "arbeitnow.co.uk"),
    "Himalayas": himalayas,
}


def unique(items: list[Opportunity]) -> Iterator[Opportunity]:
    """Drop repeats: a role is often listed twice, but keep it for each location."""
    seen: set[object] = set()
    for item in items:
        keys = {item.url, (item.type, item.title.casefold(), item.tags)}
        if not keys & seen:
            yield item
        seen |= keys
