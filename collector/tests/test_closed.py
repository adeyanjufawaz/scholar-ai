import httpx
import pytest

from collector import closed
from collector.closed import DELETE, SAVED, SITE, find_closed


def job(name):
    return f"{SITE}companies/acme/jobs/{name}"


@pytest.fixture(autouse=True)
def no_waiting(monkeypatch):
    monkeypatch.setattr(closed.time, "sleep", lambda _: None)


def client(statuses):
    def respond(request):
        assert request.url.path.startswith("/jobs/api/companies/acme/jobs/")
        status = statuses[request.url.path.rsplit("/", 1)[1]]
        if status is None:
            raise httpx.ConnectError("offline")
        return httpx.Response(status)

    return httpx.Client(transport=httpx.MockTransport(respond))


def test_only_a_confirmed_closure_counts():
    statuses = {"open": 200, "closed": 410, "missing": 404, "broken": 500, "offline": None}
    assert find_closed(client(statuses), [job(name) for name in statuses]) == [job("closed")]


def test_stops_when_asked_to_slow_down():
    assert find_closed(client({"a": 429}), [job("a")] * 5) == []


def test_tracked_and_other_jobs_are_never_deleted(connection):
    def add(url, source="Himalayas"):
        return connection.execute(
            "insert into opportunity (type, title, url, source) values ('graduate', 'Job', %s, %s)"
            " returning id",
            (url, source),
        ).fetchone()[0]

    add(job("untracked"))
    add(job("other-source"), "Added by hand")
    connection.execute("insert into application (opportunity_id) values (%s)", (add(job("tracked")),))

    assert connection.execute(SAVED, {"site": SITE}).fetchall() == [(job("untracked"),)]
    urls = [job("untracked"), job("other-source"), job("tracked")]
    assert connection.execute(DELETE, {"urls": urls}).rowcount == 1
    left = {url for (url,) in connection.execute("select url from opportunity")}
    assert left == {job("other-source"), job("tracked")}
