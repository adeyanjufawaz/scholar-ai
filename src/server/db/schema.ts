import { sql } from "drizzle-orm";
import {
  date,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { APPLICATION_STATUSES, OPPORTUNITY_TYPES } from "../../lib/constants";

export const opportunityType = pgEnum("opportunity_type", OPPORTUNITY_TYPES);
export const applicationStatus = pgEnum(
  "application_status",
  APPLICATION_STATUSES,
);

export const opportunity = pgTable("opportunity", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  type: opportunityType().notNull(),
  title: text().notNull(),
  url: text().notNull().unique(),
  source: text().notNull(),
  // Null means unconfirmed. Never fill these with a guess.
  deadline: date({ mode: "string" }),
  funding: text(),
  tags: text().array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const application = pgTable("application", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  opportunityId: integer("opportunity_id")
    .notNull()
    .unique()
    .references(() => opportunity.id, { onDelete: "restrict" }),
  status: applicationStatus().notNull().default("saved"),
  notes: text().notNull().default(""),
  sentDate: date("sent_date", { mode: "string" }),
});
