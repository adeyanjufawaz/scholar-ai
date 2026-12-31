import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { application, opportunity } from "./db/schema";
import { requireOwner } from "./session";

export async function listOpportunities(today: string) {
  await requireOwner();
  return getDb()
    .select({ opportunity, applicationId: application.id })
    .from(opportunity)
    .leftJoin(application, eq(application.opportunityId, opportunity.id))
    .orderBy(
      // Open deadlines first, then unconfirmed, then closed.
      sql`case when ${opportunity.deadline} >= ${today}::date then 0
               when ${opportunity.deadline} is null then 1
               else 2 end`,
      asc(opportunity.deadline),
      desc(opportunity.id),
    );
}

export async function listApplications() {
  await requireOwner();
  return getDb()
    .select({ application, opportunity })
    .from(application)
    .innerJoin(opportunity, eq(application.opportunityId, opportunity.id))
    .orderBy(sql`${opportunity.deadline} asc nulls last`, desc(application.id));
}
