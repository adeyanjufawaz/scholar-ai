# Code review

**Date:** 2026-12-31. **Reviewed:** the app, login, collector and tests on `feat/login` (commit `c8688fa`).

## Summary
- **Login:** no problems found. It was removed on 2027-01-02: anyone who can open the app can now change everything.
- **App:** one bug could erase saved notes. It is now fixed.
- **Collector:** some rules misread posts, so good scholarships can be hidden and funding or deadlines can be wrong.

There are 15 findings. Numbers 1 and 10 were fixed on 2027-01-02, and the other 13 are open. "Reproduced" means the bug was made to happen, not just read in the code.

## High: lost data or wrong facts
| # | Problem | Where | Fix | Evidence |
|---|---|---|---|---|
| 1 | **Fixed.** Changing a stage on an out-of-date page erases newer notes and the sent date. Saving notes can likewise undo a newer stage. | `src/components/stage-picker.tsx:51`, `src/components/application-form.tsx:40` | Save the stage separately from the notes and date | Reproduced (stage click) |
| 2 | "Covers tuition but does not cover living expenses" is saved as "Fees and living costs". | `collector/rules.py:218` | Reject matches containing "not", "only" or "own" | Reproduced |
| 3 | A partly funded award is saved as "Fully funded" if the post links to a fully funded one, or says "partially or fully funded". | `collector/rules.py:216` | Ignore "read also" links and treat mixed wording as unclear | Reproduced |
| 4 | "5 January 2027 (Round 1)" is saved as the final deadline. Once it passes, an award that is still open is skipped. | `collector/rules.py:167` | Also check the words after the date | Reproduced |
| 5 | Awards abroad for "students in Nigeria", or needing a degree from a university in Nigeria, are skipped as "hosted in Africa". | `collector/rules.py:210` | Ignore phrases that describe the applicant | Reproduced |
| 6 | Awards for "Kenyan, Ghanaian and other African students" are skipped. | `collector/rules.py:208` | Keep titles that also say "African" on its own | Reproduced |

## Medium: failed runs and crashes
| # | Problem | Where | Fix | Evidence |
|---|---|---|---|---|
| 7 | One bad item (a NUL character or a very long link) stops every source from being saved. | `collector/store.py:31` | Clean the input and save each row separately | Reproduced |
| 8 | An unexpected error in one source, such as an impossible expiry date, stops the whole run. | `collector/__main__.py:38`, `collector/sources.py:38` | Catch any error for each source, and count bad dates as malformed | Reproduced |
| 9 | If the last of 30 Himalayas requests fails, all its jobs are lost. Arbeitnow has the same weakness. | `collector/sources.py:148`, `:109` | Keep the pages already read and report the source as incomplete | Reproduced (Himalayas) |
| 10 | **Fixed.** Tracking a listing that has just been removed shows a crash page. | `src/server/actions.ts:60` | Show a message instead, and add an `error.tsx` page | Reproduced |
| 11 | A Himalayas job added by hand can be deleted when it closes, if it is not tracked. The documentation says your own entries are safe. | `collector/closed.py:14` | Mark collected rows (needs a schema change) or correct the documentation | Read in code |

## Low: wrong labels and small glitches
| # | Problem | Where | Fix | Evidence |
|---|---|---|---|---|
| 12 | PhD-only awards are saved as master's if the post mentions a master's degree. | `collector/rules.py:205` | Skip PhD titles that do not also name a master's | Reproduced |
| 13 | "Masters in Finance for Students from Turkey" is tagged as study in Turkey. | `collector/rules.py:186` | Require the country straight after "in" | Reproduced |
| 14 | "Business Developer" and "Property Developer" count as tech roles. | `collector/rules.py:249` | Add them to the excluded roles | Reproduced |
| 15 | Clicking a type tab just after typing a search may be undone if the page loads slowly. | `src/components/opportunity-search.tsx:47` | Cancel the typing timer when a link is clicked | Did not happen in a local test |

## Suggested order
1. **Before deploying:** 1 and 10 (done).
2. **Before relying on collected listings:** 2 to 6.
3. **Before scheduling the collector:** 7 to 9, and decide on 11.
4. **When convenient:** 12 to 15.

Add a test with each fix.

## Not covered
- Behaviour on Vercel and Neon, because the app is not deployed yet.
