import { expect, test, type Page } from "@playwright/test";
import { card, testDb } from "./helpers";

async function addOpportunity(
  page: Page,
  values: { title: string; url: string; type?: string; deadline?: string; source?: string; tags?: string },
) {
  await page.goto("/");
  await page.getByRole("button", { name: "Add an opportunity" }).click();
  await page.getByLabel("Title").fill(values.title);
  await page.getByLabel("Type", { exact: true }).selectOption(values.type ?? "scholarship");
  await page.getByLabel("Link", { exact: true }).fill(values.url);
  await page.getByLabel("Source").fill(values.source ?? "Test source");
  if (values.tags) await page.getByLabel(/^Tags/).fill(values.tags);
  if (values.deadline) await page.getByLabel(/^Deadline/).fill(values.deadline);
  await page.getByRole("button", { name: "Add opportunity" }).click();
}

test("adds, tracks and updates an opportunity with no deadline", async ({ page }) => {
  const title = "Unconfirmed award";
  await addOpportunity(page, { title, url: "https://example.org/unconfirmed" });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  await expect(card(page, title)).toContainText(/Deadline\s*Unconfirmed/);
  await expect(card(page, title)).toContainText(/Funding\s*Unconfirmed/);

  await page.getByRole("button", { name: `Track ${title}` }).click();
  await card(page, title).getByRole("link", { name: "In tracker" }).click();

  const tracked = card(page, title);
  const submitted = tracked.getByRole("button", { name: "Submitted" });
  await submitted.click();
  await expect(submitted).toHaveAttribute("aria-pressed", "true");
  await tracked.getByText("Date sent and notes").click();
  await tracked.getByLabel("Date sent").fill("2026-12-01");
  await tracked.getByLabel("Notes").fill("Sent the transcript");
  await tracked.getByRole("button", { name: "Save", exact: true }).click();
  await expect(tracked.getByText("Saved.", { exact: true })).toBeVisible();

  await page.reload();
  await expect(tracked).toContainText("Sent 1 Dec 2026");
  await tracked.getByText("Date sent and notes").click();
  await expect(submitted).toHaveAttribute("aria-pressed", "true");
  await expect(tracked.getByLabel("Date sent")).toHaveValue("2026-12-01");
  await expect(tracked.getByLabel("Notes")).toHaveValue("Sent the transcript");
});

test("explains a duplicate link and keeps what was typed", async ({ page }) => {
  const url = "https://example.org/duplicate";
  await addOpportunity(page, { title: "First copy", url });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  await addOpportunity(page, { title: "Second copy", url });
  await expect(page.getByText("You have already added this link.")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Second copy");
});

test("filters by type and lists open deadlines before unconfirmed and closed", async ({ page }) => {
  for (const [title, deadline] of [
    ["Role closed", "2020-01-01"],
    ["Role unconfirmed", undefined],
    ["Role later", "2099-06-01"],
    ["Role sooner", "2099-01-01"],
  ] as const) {
    await addOpportunity(page, {
      title,
      deadline,
      type: "graduate",
      url: `https://example.org/${title.replace(" ", "-")}`,
    });
    await expect(page.getByText("Opportunity added.")).toBeVisible();
  }
  await page.getByRole("link", { name: "Graduate roles" }).click();
  await expect(page.getByRole("link", { name: "Graduate roles" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText([
    "Role sooner",
    "Role later",
    "Role unconfirmed",
  ]);
  await page.getByText("Show 1 closed").click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Role closed" })).toBeVisible();

  await addOpportunity(page, {
    title: "Role abroad",
    type: "graduate",
    url: "https://example.org/abroad",
    source: "Himalayas",
    tags: "remote, united states only",
  });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  await page.getByRole("link", { name: "Graduate roles" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(3);
  const abroad = page.getByRole("heading", { name: "Role abroad" });
  await expect(abroad).toHaveCount(0);
  await page
    .getByRole("region", { name: "Remote roles that do not list Nigeria" })
    .getByText("Show 1")
    .click();
  await expect(abroad).toBeVisible();
});

test("searches by title and tag, and clears a search with no results", async ({ page }) => {
  await addOpportunity(page, {
    title: "Zephyr fellowship",
    url: "https://example.org/zephyr",
    tags: "norway",
  });
  await expect(page.getByText("Opportunity added.")).toBeVisible();

  const search = page.getByLabel("Search opportunities");
  await search.fill("zephyr NORWAY");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Zephyr fellowship"]);
  await expect(page).toHaveURL(/q=zephyr/);

  await search.fill("no such thing");
  await expect(page.getByText("Nothing matches that search")).toBeVisible();
  await page.getByRole("link", { name: "Clear search" }).click();
  await expect(card(page, "Zephyr fellowship")).toBeVisible();
  await expect(search).toHaveValue("");
});

test("an out-of-date page does not undo a newer stage, notes or sent date", async ({ page, context }) => {
  const title = "Two tabs award";
  await addOpportunity(page, { title, url: "https://example.org/two-tabs" });
  await page.getByRole("button", { name: `Track ${title}` }).click();
  await expect(card(page, title).getByRole("link", { name: "In tracker" })).toBeVisible();

  const stale = await context.newPage();
  await stale.goto("/tracker");
  await expect(card(stale, title)).toBeVisible();
  await page.goto("/tracker");
  await card(page, title).getByText("Date sent and notes").click();
  await card(page, title).getByLabel("Date sent").fill("2026-12-02");
  await card(page, title).getByLabel("Notes").fill("Newer notes");
  await card(page, title).getByRole("button", { name: "Save", exact: true }).click();
  await expect(card(page, title).getByText("Saved.", { exact: true })).toBeVisible();

  // The other tab still shows empty notes when it changes the stage.
  const drafting = card(stale, title).getByRole("button", { name: "Drafting" });
  await drafting.click();
  await expect(drafting).toHaveAttribute("aria-pressed", "true");

  // This tab still shows the old stage when it saves the notes.
  await card(page, title).getByLabel("Notes").fill("Newest notes");
  await card(page, title).getByRole("button", { name: "Save", exact: true }).click();
  await expect(card(page, title)).toContainText("Newest notes");

  await page.reload();
  await expect(card(page, title)).toContainText("Newest notes");
  await expect(card(page, title)).toContainText("Sent 2 Dec 2026");
  await expect(card(page, title).getByRole("button", { name: "Drafting" })).toHaveAttribute("aria-pressed", "true");
});

test("explains that a listing was removed instead of crashing", async ({ page }) => {
  const title = "Vanishing award";
  const url = "https://example.org/vanishing";
  await addOpportunity(page, { title, url });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  const db = testDb();
  await db`delete from opportunity where url = ${url}`;
  await db.end();

  await page.getByRole("button", { name: `Track ${title}` }).click();
  await expect(card(page, title)).toContainText("This listing has been removed.");
});

test("fits the header on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add an opportunity" })).toBeInViewport({ ratio: 1 });
});
