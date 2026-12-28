ALTER TYPE "public"."user_role" ADD VALUE 'staff';
--> statement-breakpoint
CREATE TYPE "public"."admin_invitation_status" AS ENUM('pending', 'accepted', 'revoked');
--> statement-breakpoint
CREATE TABLE "admin_invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" NOT NULL,
	"token_hash" text NOT NULL,
	"status" "admin_invitation_status" DEFAULT 'pending' NOT NULL,
	"invited_by" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_invitation" ADD CONSTRAINT "admin_invitation_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "admin_invitation_email_index" ON "admin_invitation" ("email");
--> statement-breakpoint
CREATE INDEX "admin_invitation_token_hash_index" ON "admin_invitation" ("token_hash");
