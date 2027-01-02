import postgres from "postgres";
import type { Page } from "@playwright/test";

/** Direct access to the local test database, never a real one. */
export const testDb = () =>
  postgres("postgres://scholar:scholar@127.0.0.1:5433/scholar_test", { max: 1 });

export const card = (page: Page, title: string) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });
