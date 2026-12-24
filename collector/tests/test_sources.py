import json
from datetime import date

import pytest

from collector import sources
from collector.sources import SOURCES, unique

TODAY = date(2026, 12, 24)
FEED = b"""<?xml version="1.0"?><rss version="2.0"><channel><item>
<title>Example Masters Scholarship &#8211; Fully Funded</title>
<link>https://www.scholarshipregion.com/example/</link>
<description><![CDATA[<p onclick="x()">For Nigeria. The deadline is April 23, 2027.</p>]]></description>
<category>Masters Scholarships</category></item>
<item><title>No link masters</title></item></channel></rss>"""


@pytest.fixture(autouse=True)
def no_waiting(monkeypatch):
    monkeypatch.setattr(sources.time, "sleep", lambda _: None)


def test_reads_a_feed():
    result = SOURCES["Scholarship Region"](lambda _: FEED, TODAY)
    assert [item.deadline for item in result.kept] == [date(2027, 4, 23)]
    assert result.skipped == {"unexpected link": 1}


def test_an_empty_feed_is_an_error():
    with pytest.raises(ValueError, match="no entries"):
        SOURCES["Scholarship Region"](lambda _: b"<html>Moved</html>", TODAY)


def test_reads_himalayas_and_survives_bad_items():
    job = {
        "title": "Junior Developer",
        "guid": "https://himalayas.app/companies/a/jobs/b",
        "companyName": "Acme",
        "locationRestrictions": ["Germany"],
        "expiryDate": 1893456000,
    }
    expired = {**job, "expiryDate": 1500000000}
    result = SOURCES["Himalayas"](lambda _: json.dumps({"jobs": [job, expired, {}]}).encode(), TODAY)
    items = list(unique(result.kept))
    assert [item.title for item in items] == ["Junior Developer at Acme"]
    assert items[0].deadline is None
    assert result.skipped["listing expired"] and result.skipped["malformed"]
