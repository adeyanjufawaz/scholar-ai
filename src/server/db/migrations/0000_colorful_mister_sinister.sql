CREATE TYPE "public"."application_status" AS ENUM('saved', 'drafting', 'submitted', 'interview', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."opportunity_type" AS ENUM('scholarship', 'graduate');--> statement-breakpoint
CREATE TABLE "application" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "application_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"opportunity_id" integer NOT NULL,
	"status" "application_status" DEFAULT 'saved' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"sent_date" date,
	CONSTRAINT "application_opportunity_id_unique" UNIQUE("opportunity_id")
);
--> statement-breakpoint
CREATE TABLE "opportunity" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "opportunity_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"type" "opportunity_type" NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"source" text NOT NULL,
	"deadline" date,
	"funding" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "opportunity_url_unique" UNIQUE("url")
);
--> statement-breakpoint
ALTER TABLE "application" ADD CONSTRAINT "application_opportunity_id_opportunity_id_fk" FOREIGN KEY ("opportunity_id") REFERENCES "public"."opportunity"("id") ON DELETE restrict ON UPDATE no action;