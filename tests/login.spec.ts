import { expect, test } from "@playwright/test";
import { OWNER_ID, sessionCookie } from "./session";

test("sends signed-out visitors to the login page", async ({ page, request }) => {
  for (const path of ["/", "/tracker"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    await page.goto(path);
    await expect(page).toHaveURL("/login");
  }
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
});

test("refuses another GitHub account and a forged session", async ({ page, context }) => {
  const forged = await sessionCookie(OWNER_ID, "a-different-secret-that-is-long-enough");
  for (const cookie of [await sessionCookie("1002"), forged]) {
    await context.addCookies([cookie]);
    await page.goto("/tracker");
    await expect(page).toHaveURL("/login");
  }
  await page.goto("/login?error=AccessDenied");
  await expect(page.getByText("That GitHub account cannot use this app.")).toBeVisible();
});

test("does not save anything once the session is gone", async ({ page, context }) => {
  const title = "Must not be saved";
  await context.addCookies([await sessionCookie(OWNER_ID)]);
  await page.goto("/");
  await page.getByRole("button", { name: "Add an opportunity" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Link", { exact: true }).fill("https://example.org/not-saved");
  await page.getByLabel("Source").fill("Test source");
  await context.clearCookies();
  await page.getByRole("button", { name: "Add opportunity" }).click();
  await expect(page).toHaveURL("/login");

  await context.addCookies([await sessionCookie(OWNER_ID)]);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add an opportunity" })).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
});

test("fits the header on a small phone", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await context.addCookies([await sessionCookie(OWNER_ID)]);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Sign out" })).toBeInViewport({ ratio: 1 });
});

test("signs out", async ({ page, context }) => {
  await context.addCookies([await sessionCookie(OWNER_ID)]);
  await page.goto("/");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/tracker");
  await expect(page).toHaveURL("/login");
});
