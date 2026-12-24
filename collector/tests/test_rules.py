from datetime import date

import pytest

from collector.rules import (
    Entry,
    Skip,
    clean_url,
    find_deadline,
    graduate_role,
    make_tags,
    plain_text,
    remote_tags,
    scholarship,
)

TODAY = date(2026, 12, 24)


def award(title, text="A master's award.", categories=()):
    entry = Entry(title, "https://www.example.org/a?utm_source=rss", text, tuple(categories))
    return scholarship(entry, "Example", "example.org", TODAY)


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Masters Degree Deadline: 31 Mar 2027 (annual) Study in: UK", date(2027, 3, 31)),
        ("The deadline to apply is April 23, 2027.", date(2027, 4, 23)),
        ("Application Deadline: 5th January 2027 Apply. The deadline is 5 January 2027", date(2027, 1, 5)),
        ("Deadline: 15 Jan/Apr 2027 (annual)", None),
        ("Deadline: 5 Jan 2027 (most courses)", None),
        ("The first-round deadline is February 28, 2027", None),
        ("Application Deadline: Online: May 17, 2027. On-Campus: June 1, 2027", None),
        ("Deadline: 1 Feb 2027. For others the deadline is 1 May 2027", None),
        ("Deadline: 31 Feb 2027", None),
        ("Early application deadline: 1 Feb 2027", None),
        ("Round 1 deadline: 5 Jan 2027", None),
        ("Deadline: 1 Feb 2027 for scholarship applicants, 1 May for others", None),
        ("It is early. The deadline is 1 Feb 2027 at 11:45 am", date(2027, 2, 1)),
        ("Course starts 1 September 2027", None),
    ],
)
def test_deadline_is_only_used_when_unambiguous(text, expected):
    assert find_deadline(text) == expected


def test_unknown_facts_stay_empty_and_are_tagged():
    item = award("Example Masters Scholarship in Sweden 2027")
    assert item.deadline is None and item.funding is None
    assert item.tags == ("masters", "sweden", "check eligibility", "check funding")
    assert item.url == "https://www.example.org/a"


def test_stated_facts_are_kept_with_their_source():
    item = award(
        "Cyber Masters 2027 | Fully Funded",
        "Study cybersecurity. Open to Nigeria. Deadline: 1 March 2027. Study in: UK Course starts",
    )
    assert item.funding == "Fully funded, according to Example"
    assert item.deadline == date(2027, 3, 1)
    assert item.tags == ("masters", "computer science", "uk", "mentions nigeria")


@pytest.mark.parametrize(
    ("title", "text", "reason"),
    [
        ("Top 10 Scholarships in Denmark", "master's", "roundup"),
        ("60 Master's, PhD Scholarships Currently Open", "", "roundup"),
        ("Bursary Scheme 2027 for young South Africans", "master's", "nationality"),
        ("Scholarship for Southern Africans at Durham", "master's", "nationality"),
        ("Undergraduate Award 2027", "master's", "undergraduate"),
        ("Mastercard Foundation Award", "For researchers", "not master's"),
        ("Masters Award", "Gives £10,000 towards the tuition fees", "partly"),
        ("Masters Award", "Offers up to 50% off tuition fees", "partly"),
        ("Masters Award in South Africa", "", "hosted"),
        ("University of Global Health Equity Masters Award", "", "hosted"),
        ("Masters Award", "Deadline: 1 Dec 2026 (annual)", "passed"),
    ],
)
def test_scholarships_that_do_not_fit_are_skipped(title, text, reason):
    with pytest.raises(Skip, match=reason):
        award(title, text)


@pytest.mark.parametrize(
    "text", ["This is not a fully funded scholarship.", "It is no longer fully funded."]
)
def test_denied_full_funding_is_not_claimed(text):
    item = award("Example Masters", text)
    assert item.funding is None and "check funding" in item.tags


@pytest.mark.parametrize(
    "text", ["Citizens of Nigeria are not eligible.", "All countries except Nigeria."]
)
def test_doubtful_nigeria_mentions_ask_for_a_check(text):
    tags = award("Example Masters", text).tags
    assert "check eligibility" in tags and "mentions nigeria" not in tags


def test_mixed_funding_is_not_called_fully_funded():
    item = award("Example Masters | Fully Funded", "A limited number of fully funded awards.")
    assert item.funding == "Some awards fully funded, according to Example"


def test_call_to_action_is_removed_from_titles():
    assert award("Example Masters 2027 | How To Apply").title == "Example Masters 2027"


def test_awards_for_all_africans_are_kept():
    assert award("KU Leuven Scholarship for African Students in Belgium 2027")


@pytest.mark.parametrize(
    "url", ["javascript:alert(1)", "https://evil.test/a", "https://notexample.org/", ""]
)
def test_links_must_be_on_the_source_site(url):
    with pytest.raises(Skip):
        clean_url(url, "example.org")


def test_html_is_removed():
    assert plain_text("<p>A&amp;B<script>x()</script> <b>c</b></p>") == "A&B c"


def role(title, entry_level=False):
    return graduate_role(
        Entry(title, "https://example.org/j"), "Acme", "Example", "example.org", ["Berlin"], entry_level
    )


@pytest.mark.parametrize(
    ("title", "entry_level"),
    [
        ("Graduate Software Developer - IT Services", False),
        ("Graduate AI Transformation Lead", False),
        ("Junior/Medior AI Consultant", False),
        ("Software Engineer", True),
    ],
)
def test_graduate_tech_roles_are_kept(title, entry_level):
    assert role(title, entry_level).title == f"{title} at Acme"


@pytest.mark.parametrize(
    ("title", "entry_level"),
    [
        ("Software Engineer", False),
        ("Senior Software Engineer", True),
        ("Software Engineer II", True),
        ("Bioinformatics Specialist - Doctorate Level", True),
        ("QA Testers wanted in Uruguay", True),
        ("Software Engineer Intern", True),
        ("IT/Software Sales Executive", True),
        ("(Junior) Tragwerksplaner Hochbau", False),
        ("Junior Analyst: does it matter", False),
    ],
)
def test_other_roles_are_skipped(title, entry_level):
    with pytest.raises(Skip):
        role(title, entry_level)


def test_remote_limits_become_tags():
    assert remote_tags(["United States"]) == ["remote", "United States only"]
    assert remote_tags(["Ghana", "Nigeria"]) == ["remote", "open to nigeria"]
    assert remote_tags([]) == ["remote", "check location"]
    with pytest.raises(Skip):
        remote_tags(["Kenya"])


def test_tags_are_tidy():
    assert make_tags("Naarden, Noord-Holland", "", "UK", "uk") == ("naarden noord-holland", "uk")
