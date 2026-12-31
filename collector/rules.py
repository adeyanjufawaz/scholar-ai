"""Decides what to keep from a feed. Nothing here guesses: unclear facts stay None."""

import html
import re
from dataclasses import dataclass
from datetime import date
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


@dataclass(frozen=True)
class Entry:
    """One item as a source sent it, reduced to plain text."""

    title: str
    url: str
    text: str = ""
    categories: tuple[str, ...] = ()


@dataclass(frozen=True)
class Opportunity:
    type: str
    title: str
    url: str
    source: str
    deadline: date | None
    funding: str | None
    tags: tuple[str, ...]


class Skip(Exception):
    """The entry does not match what the user is looking for."""


def rx(pattern: str) -> re.Pattern[str]:
    return re.compile(pattern, re.IGNORECASE)


def plain_text(value: object) -> str:
    text = re.sub(r"(?s)<(script|style)\b.*?</\1>|<[^>]+>", " ", str(value or ""))
    text = html.unescape(text).replace("’", "'")
    return re.sub(r"\s+", " ", text).strip()


def clean_url(value: str, domains: str | tuple[str, ...]) -> str:
    """Accept only web links on the source's own site, without tracking."""
    parts = urlsplit(value.strip())
    host = (parts.hostname or "").lower()
    allowed = (domains,) if isinstance(domains, str) else domains
    if parts.scheme not in ("http", "https") or not any(
        host == domain or host.endswith("." + domain) for domain in allowed
    ):
        raise Skip("unexpected link")
    query = [(k, v) for k, v in parse_qsl(parts.query) if not k.startswith("utm_")]
    return urlunsplit((parts.scheme, host, parts.path or "/", urlencode(query), ""))


def make_tags(*tags: str) -> tuple[str, ...]:
    cleaned = (" ".join(tag.replace(",", " ").lower().split())[:50] for tag in tags)
    return tuple(dict.fromkeys(tag for tag in cleaned if tag))


# --- Places -----------------------------------------------------------------

AFRICAN_COUNTRIES = (
    "Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cameroon|Cape Verde|"
    "Chad|Congo|Djibouti|Egypt|Eritrea|Eswatini|Ethiopia|Gabon|Gambia|Ghana|"
    "Guinea|Ivory Coast|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|"
    "Mauritania|Mauritius|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|"
    "Senegal|Seychelles|Sierra Leone|Somalia|South Africa|South Sudan|Sudan|"
    "Tanzania|Togo|Tunisia|Uganda|Zambia|Zimbabwe"
)
AFRICAN = rx(rf"^(?:{AFRICAN_COUNTRIES})$")
HOSTED_IN_AFRICA = rx(
    rf"(?:study in:?|tenable (?:in|at)|(?:university|college|school|institute)\b[^.]{{0,60}}? in)"
    rf" (?:the )?(?:{AFRICAN_COUNTRIES})\b"
)
# The second name is a university in Rwanda whose posts do not say so.
TITLE_IN_AFRICA = rx(
    rf"\bin (?:{AFRICAN_COUNTRIES})\b|University of Global Health Equity"
)

DESTINATIONS = {
    "uk": r"UK|United Kingdom|England|Scotland|Wales",
    "usa": r"USA|U\.S\.A?\.?|United States",
    **{
        name.lower(): name
        for name in (
            "Australia Austria Belgium Canada China Denmark Finland France Germany "
            "Hungary Ireland Italy Japan Lebanon Malaysia Netherlands Norway Poland "
            "Portugal Qatar Singapore Spain Sweden Switzerland Taiwan Turkey"
        ).split()
    },
    "new zealand": "New Zealand",
    "south korea": "South Korea|Korea",
    "saudi arabia": "Saudi Arabia",
    "europe": "Europe",
}

# --- Scholarships -----------------------------------------------------------

ROUNDUP = rx(
    r"^(?:top\s+)?\d{1,3}\+?\s.*\b(?:scholarships|fellowships|opportunities)\b"
    r"|^(?:new scholarships|list of)\b|currently open"
)
CALL_TO_ACTION = rx(r"\s*\|\s*(?:how to apply|apply now)\s*$")
MASTERS = rx(r"\bmaster(?:'?s)?\b(?!card)|\bpostgraduate\b|\bm\.?sc\b|\bmba\b|\bll\.?m\b")
UNDERGRADUATE = rx(r"\b(?:undergraduate|bachelor)")
# Awards named for a nationality or region that does not include Nigeria.
OTHER_NATIONALITY = rx(
    r"\b(?:South(?:ern)? African|East African|North African|Kenyan|Ghanaian|Ugandan|"
    r"Tanzanian|Rwandan|Ethiopian|Zimbabwean|Zambian|Malawian|Egyptian|Moroccan|"
    r"Cameroonian|Indian|Pakistani|Bangladeshi|Nepali|Nepalese|Sri Lankan|"
    r"Indonesian|Vietnamese|Filipino|Palestinian|Syrian|Ukrainian|Latin American)s?\b"
    r"(?! (?:Institute|Universit|School))"
)
FULLY_FUNDED = rx(r"\bfully[- ]funded\b")
NOT_FULLY_FUNDED = rx(
    r"\b(?:not|never|isn't|aren't|no longer|previously|formerly)\b[^.]{0,25}\bfully[- ]funded\b"
)
NIGERIA = rx(r"\bnigerian?s?\b")
# Nigeria close to a negative word. It may be harmless, so it only means "check".
NIGERIA_DOUBTFUL = rx(
    r"\b(?:not|except|excluding|excluded?s?|ineligible|other than)\b[^.]{0,60}\bnigerian?s?\b"
    r"|\bnigerian?s?\b[^.]{0,60}\b(?:not|ineligible|excluded)\b"
)
SOME_FULLY_FUNDED = rx(
    r"\b(?:limited number of|some|few) (?:of )?(?:\w+ )?fully[- ]funded|full (?:and|or) partial"
)
TUITION_AND_LIVING = rx(
    r"\b(?:covers?|includes?:?|provides?)\b[^.]{0,60}\b(?:tuition|course|full) fees?\b"
    r"[^.]{0,80}\b(?:living (?:costs?|expenses|allowance)|stipend)"
)
PARTLY_FUNDED = rx(
    r"[£€$][\d,]+ (?:off|towards?)\b|\bup to [£€$][\d,]+ off"
    r"|\b\d{1,2}% (?:or \d+% )?(?:off|tuition|discount|reduction)"
    r"|\btuition discount\b|\bpartial(?:ly)?[- ](?:funded|scholarships?|tuition)"
)
COMPUTING = rx(
    r"computer science|computing|informatics|software|cyber ?security|data science|"
    r"artificial intelligence|machine learning|information technology"
)

MONTHS = {
    name: number
    for number, name in enumerate(
        "jan feb mar apr may jun jul aug sep oct nov dec".split(), start=1
    )
}
MONTH = r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?"
DEADLINE = rx(
    r"\bdeadline(?: to apply| for applications)?\s*(?::|\bis\b)?\s*(?:on )?"
    rf"(?:(\d{{1,2}})(?:st|nd|rd|th)? {MONTH},? (20\d\d)|{MONTH} (\d{{1,2}})(?:st|nd|rd|th)?,? (20\d\d))"
)
NOT_FINAL = rx(r"\b(?:rounds?|early|priority|first|previous|last)\b")
VARIES = rx(r"\bmost\b|\bsome\b|^\s*(?:/|or\b|and\b|&)")
ANOTHER_DATE = rx(rf"\b\d{{1,2}}(?:st|nd|rd|th)? {MONTH}(?![a-z])|\b{MONTH} \d{{1,2}}\b")


def find_deadline(text: str) -> date | None:
    """Return a date only when the text gives one unambiguous final deadline."""
    found: set[date] = set()
    for match in DEADLINE.finditer(text):
        # Only the rest of the same sentence can qualify the date.
        before = re.split(r"[.;|]", text[max(0, match.start() - 40) : match.start()])[-1]
        after = re.split(r"[.;|]", text[match.end() : match.end() + 80])[0]
        if NOT_FINAL.search(before) or VARIES.search(after) or ANOTHER_DATE.search(after):
            return None
        day, month, year = match.group(1, 2, 3)
        if not day:
            month, day, year = match.group(4, 5, 6)
        try:
            found.add(date(int(year), MONTHS[month[:3].lower()], int(day)))
        except ValueError:
            return None
    return found.pop() if len(found) == 1 else None


def find_destinations(entry: Entry) -> list[str]:
    study_in = re.search(r"Study in: ([^.]{2,60}?)(?: Course starts|\.|$)", entry.text)
    places = [f"in {study_in[1]}"] if study_in else []
    places += [entry.title, *(c for c in entry.categories if rx("^stud|scholarships in").search(c))]
    found = [
        tag
        for tag, names in DESTINATIONS.items()
        if any(re.search(rf"\bin (?:the )?[^|]*?\b(?:{names})(?!\w)", p) for p in places)
    ]
    # "europe" adds nothing once a country is known.
    return [tag for tag in found if tag != "europe"] or found


def scholarship(entry: Entry, source: str, domain: str, today: date) -> Opportunity:
    title = CALL_TO_ACTION.sub("", entry.title)
    text = entry.text
    categories = " | ".join(entry.categories)
    everything = f"{title} | {categories} | {text}"
    intro = f"{title} | {categories} | {text[:1000]}"

    if not title:
        raise Skip("no title")
    if ROUNDUP.search(title) or rx("weekly roundup|list of").search(categories):
        raise Skip("roundup post")
    if UNDERGRADUATE.search(title) and not MASTERS.search(title):
        raise Skip("undergraduate")
    if not MASTERS.search(everything):
        raise Skip("not master's")
    names_nigeria = NIGERIA.search(everything) and not NIGERIA_DOUBTFUL.search(everything)
    if OTHER_NATIONALITY.search(title) and not NIGERIA.search(title):
        raise Skip("other nationality")
    if TITLE_IN_AFRICA.search(title) or HOSTED_IN_AFRICA.search(text[:1500]):
        raise Skip("hosted in Africa")

    funding = None
    if SOME_FULLY_FUNDED.search(text):
        funding = f"Some awards fully funded, according to {source}"
    elif FULLY_FUNDED.search(f"{title} | {text}") and not NOT_FULLY_FUNDED.search(text):
        funding = f"Fully funded, according to {source}"
    elif TUITION_AND_LIVING.search(text):
        funding = f"Fees and living costs, according to {source}"
    elif PARTLY_FUNDED.search(intro):
        raise Skip("partly funded")

    deadline = find_deadline(text)
    if deadline and deadline < today:
        raise Skip("deadline passed")
    if not deadline and "closed" in (c.lower() for c in entry.categories):
        raise Skip("marked closed")

    return Opportunity(
        type="scholarship",
        title=title[:300],
        url=clean_url(entry.url, domain),
        source=source,
        deadline=deadline,
        funding=funding,
        tags=make_tags(
            "masters",
            "computer science" if COMPUTING.search(everything) else "",
            *find_destinations(entry),
            "mentions nigeria" if names_nigeria else "check eligibility",
            "" if funding else "check funding",
        ),
    )


# --- Graduate roles ---------------------------------------------------------

TECH_ROLE = rx(
    r"software|\b(?:web|mobile|app|java|python|php|\.net|react|game|salesforce|wordpress) ?"
    r"(?:developer|engineer)|developer|entwickler|programmer|front[- ]?end|back[- ]?end|"
    r"full[- ]?stack|devops|\bcloud\b|\bdata (?:analyst|scien|engineer)|machine learning|"
    r"\b(?:AI|ML)\b|cyber|\bsecurity (?:analyst|engineer)|(?-i:\bIT\b)|\bQA\b|"
    r"test (?:automation|engineer)|network engineer|\bsystems? (?:engineer|admin)|"
    r"product (?:manager|designer)|\bU[XI]\b|site reliability|technical support|"
    r"support engineer|embedded|firmware|database|informati(?:k|cs)"
)
GRADUATE_ROLE = rx(
    r"\bjunior\b|\bjr\b|\bfresher\b|\bgraduate\b|\bnew grad\b|\bentry[- ]level\b|\btrainee(?:ship)?\b|"
    r"\bearly careers?\b|\bengineer (?:i|1)\b|\bdeveloper (?:i|1)\b|absolvent|berufseinsteiger"
)
WRONG_ROLE = rx(
    r"\bintern(?:ship)?s?\b|working student|werkstudent|\bstudent\b|\bph\.?d\b|praktik|"
    r"\bdoctorate\b|\btesters wanted\b|\bsales\b|account executive|recruit|marketing|business development|freelance"
)
SENIOR_ROLE = rx(r"\b(?:II|III|IV|senior|sr|principal|staff|director|head|lead|manager|architect)\b")


def graduate_role(
    entry: Entry,
    company: str,
    source: str,
    domain: str | tuple[str, ...],
    tags: list[str],
    entry_level: bool = False,
) -> Opportunity:
    title = entry.title
    labelled = bool(GRADUATE_ROLE.search(title))
    if not title or not TECH_ROLE.search(title):
        raise Skip("not a tech role")
    if WRONG_ROLE.search(title):
        raise Skip("internship or non-tech role")
    if not labelled and (not entry_level or SENIOR_ROLE.search(title)):
        raise Skip("not a graduate role")
    return Opportunity(
        type="graduate",
        title=(f"{title} at {company}" if company else title)[:300],
        url=clean_url(entry.url, domain),
        source=source,
        deadline=None,
        funding=None,
        tags=make_tags(*tags),
    )


def remote_tags(countries: list[str]) -> list[str]:
    """Describe where a remote job accepts applicants from."""
    if not countries:
        # Himalayas leaves the list empty for jobs open worldwide.
        return ["remote", "worldwide"]
    if "Nigeria" in countries:
        return ["remote", "open to nigeria"]
    if all(AFRICAN.match(country) for country in countries):
        raise Skip("Africa only")
    if len(countries) > 3:
        return ["remote", f"{len(countries)} countries"]
    return ["remote", *(f"{country} only" if len(countries) == 1 else country for country in countries)]
