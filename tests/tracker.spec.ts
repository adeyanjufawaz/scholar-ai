import { expect, test, type Page } from "@playwright/test";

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

const card = (page: Page, title: string) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });

test("adds, tracks and updates an opportunity with no deadline", async ({ page }) => {
  const title = "Unconfirmed award";
  await addOpportunity(page, { title, url: "https://example.org/unconfirmed" });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  await expect(card(page, title)).toContainText("Deadline: Unconfirmed");
  await expect(card(page, title)).toContainText("Funding: Unconfirmed");

  await page.getByRole("button", { name: `Track ${title}` }).click();
  await card(page, title).getByRole("link", { name: "In tracker" }).click();

  const tracked = card(page, title);
  await tracked.getByText("Update application").click();
  await tracked.getByLabel("Status").selectOption("submitted");
  await tracked.getByLabel("Date sent").fill("2026-12-01");
  await tracked.getByLabel("Notes").fill("Sent the transcript");
  await tracked.getByRole("button", { name: "Save" }).click();
  await expect(tracked.getByText("Saved.", { exact: true })).toBeVisible();

  await page.reload();
  await expect(tracked).toContainText("Sent 1 Dec 2026");
  await tracked.getByText("Update application").click();
  await expect(tracked.getByLabel("Status")).toHaveValue("submitted");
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
    "Role closed",
  ]);

  await addOpportunity(page, {
    title: "Role abroad",
    type: "graduate",
    url: "https://example.org/abroad",
    source: "Himalayas",
    tags: "remote, united states only",
  });
  await expect(page.getByText("Opportunity added.")).toBeVisible();
  await page.getByRole("link", { name: "Graduate roles" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(5);
  await page.getByLabel(/^Hide 1 remote job/).check();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Role abroad" })).toHaveCount(0);
  await page.getByLabel(/^Hide 1 remote job/).uncheck();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(5);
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
  await expect(page.getByText("Nothing matches these filters")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(card(page, "Zephyr fellowship")).toBeVisible();
  await expect(search).toHaveValue("");
});
