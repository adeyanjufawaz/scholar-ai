import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import type { OpportunityType } from "@/lib/constants";
import { getDb } from "./db";
import { application, opportunity } from "./db/schema";

export function listOpportunities(today: string, type?: OpportunityType) {
  return getDb()
    .select({ opportunity, applicationId: application.id })
    .from(opportunity)
    .leftJoin(application, eq(application.opportunityId, opportunity.id))
    .where(type ? eq(opportunity.type, type) : undefined)
    .orderBy(
      // Open deadlines first, then unconfirmed, then closed.
      sql`case when ${opportunity.deadline} >= ${today}::date then 0
               when ${opportunity.deadline} is null then 1
               else 2 end`,
      asc(opportunity.deadline),
      desc(opportunity.id),
    );
}

export function listApplications() {
  return getDb()
    .select({ application, opportunity })
    .from(application)
    .innerJoin(opportunity, eq(application.opportunityId, opportunity.id))
    .orderBy(sql`${opportunity.deadline} asc nulls last`, desc(application.id));
}
