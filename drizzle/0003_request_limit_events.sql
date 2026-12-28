CREATE TABLE "request_limit_event" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"created_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE INDEX "request_limit_event_key_index" ON "request_limit_event" ("key");
--> statement-breakpoint
CREATE INDEX "request_limit_event_created_at_index" ON "request_limit_event" ("created_at");
