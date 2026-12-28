ALTER TABLE "admin_invitation" ADD COLUMN "revision" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
CREATE TABLE "admin_invitation_delivery" (
	"invitation_id" text PRIMARY KEY NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"claimed_until" timestamp with time zone,
	"last_attempt_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_invitation_delivery" ADD CONSTRAINT "admin_invitation_delivery_invitation_id_admin_invitation_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."admin_invitation"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "admin_invitation_delivery_claimed_until_index" ON "admin_invitation_delivery" ("claimed_until");
