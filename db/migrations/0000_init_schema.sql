CREATE TABLE "acceptance_record" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tenant_id" varchar(26),
	"subject_id" text NOT NULL,
	"subject_name" text,
	"subject_email" text,
	"subject_role" text,
	"agreement_version_id" bigint NOT NULL,
	"application" text NOT NULL,
	"app_version" text,
	"method" text NOT NULL,
	"decision" text NOT NULL,
	"action_description" text,
	"statement_shown" text,
	"screen_version" text,
	"session_id" text,
	"ip_address" text,
	"device_info" text,
	"on_behalf_of_org" boolean DEFAULT false NOT NULL,
	"rep_info" jsonb,
	"accepted_at" timestamp with time zone NOT NULL,
	CONSTRAINT "acceptance_record_decision_check" CHECK ("acceptance_record"."decision" IN ('ACCEPTED', 'ACKNOWLEDGED', 'DECLINED'))
);
--> statement-breakpoint
CREATE TABLE "admin_user_tenant" (
	"user_id" bigint NOT NULL,
	"tenant_id" varchar(26) NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	CONSTRAINT "admin_user_tenant_user_id_tenant_id_pk" PRIMARY KEY("user_id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"status" text NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_users_email_unique" UNIQUE("email"),
	CONSTRAINT "admin_users_role_check" CHECK ("admin_users"."role" IN ('Super Admin', 'Legal Administrator', 'Support / Operations', 'Organization Admin', 'Read-only Auditor')),
	CONSTRAINT "admin_users_status_check" CHECK ("admin_users"."status" IN ('INVITED', 'ACTIVE', 'DISABLED'))
);
--> statement-breakpoint
CREATE TABLE "agreement" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tenant_id" varchar(26),
	"agreement_key" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"audience" text,
	"acceptance_type" text NOT NULL,
	"org_level" boolean DEFAULT false NOT NULL,
	"acceptance_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"owner_user_id" bigint,
	"legal_entity" text,
	"language" text DEFAULT 'en-US' NOT NULL,
	"format" text DEFAULT 'RICH_TEXT' NOT NULL,
	"internal_notes" text,
	"is_public" boolean DEFAULT true NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agreement_agreement_key_unique" UNIQUE("agreement_key"),
	CONSTRAINT "agreement_slug_unique" UNIQUE("slug"),
	CONSTRAINT "agreement_acceptance_type_check" CHECK ("agreement"."acceptance_type" IN ('contractual', 'privacy_ack', 'optional', 'info'))
);
--> statement-breakpoint
CREATE TABLE "agreement_version" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"agreement_id" bigint NOT NULL,
	"version_label" text NOT NULL,
	"previous_version_label" text,
	"status" text NOT NULL,
	"content" text NOT NULL,
	"acceptance_statement" text,
	"screen_version" text DEFAULT 'ASV-1.0' NOT NULL,
	"change_summary" text,
	"is_material" boolean DEFAULT false NOT NULL,
	"reacceptance_required" boolean DEFAULT false NOT NULL,
	"email_notification_required" boolean DEFAULT false NOT NULL,
	"arbitration_change" boolean DEFAULT false NOT NULL,
	"has_arbitration_provision" boolean DEFAULT false NOT NULL,
	"effective_date" date,
	"scheduled_at" timestamp with time zone,
	"acceptance_deadline" date,
	"created_by" bigint,
	"submitted_by" bigint,
	"submitted_at" timestamp with time zone,
	"approved_by" bigint,
	"approval_reference" text,
	"approval_note" text,
	"approved_at" timestamp with time zone,
	"published_by" bigint,
	"published_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agreement_version_agreement_label_uq" UNIQUE("agreement_id","version_label"),
	CONSTRAINT "agreement_version_status_check" CHECK ("agreement_version"."status" IN ('DRAFT', 'IN_LEGAL_REVIEW', 'APPROVED', 'SCHEDULED', 'PUBLISHED', 'SUPERSEDED'))
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tenant_id" varchar(26),
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" bigint,
	"actor_label" text NOT NULL,
	"event_type" text NOT NULL,
	"entity_type" text,
	"entity_id" text,
	"previous_state" jsonb,
	"new_state" jsonb,
	"reference" jsonb
);
--> statement-breakpoint
CREATE TABLE "invite_token" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" bigint NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invite_token_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "refresh_token" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" bigint NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "refresh_token_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" varchar(26) PRIMARY KEY NOT NULL,
	"account_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"legal_name" text,
	"type" text,
	"address" text,
	"logo_path" varchar(500),
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenants_account_id_unique" UNIQUE("account_id")
);
--> statement-breakpoint
ALTER TABLE "acceptance_record" ADD CONSTRAINT "acceptance_record_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "acceptance_record" ADD CONSTRAINT "acceptance_record_agreement_version_id_agreement_version_id_fk" FOREIGN KEY ("agreement_version_id") REFERENCES "public"."agreement_version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_user_tenant" ADD CONSTRAINT "admin_user_tenant_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_user_tenant" ADD CONSTRAINT "admin_user_tenant_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement" ADD CONSTRAINT "agreement_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement" ADD CONSTRAINT "agreement_owner_user_id_admin_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_agreement_id_agreement_id_fk" FOREIGN KEY ("agreement_id") REFERENCES "public"."agreement"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_submitted_by_admin_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_approved_by_admin_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_published_by_admin_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_admin_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invite_token" ADD CONSTRAINT "invite_token_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_token" ADD CONSTRAINT "refresh_token_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "acceptance_record_subject_idx" ON "acceptance_record" USING btree ("subject_id","accepted_at" DESC);--> statement-breakpoint
CREATE INDEX "acceptance_record_tenant_idx" ON "acceptance_record" USING btree ("tenant_id","accepted_at" DESC);--> statement-breakpoint
CREATE UNIQUE INDEX "one_published_per_agreement" ON "agreement_version" USING btree ("agreement_id") WHERE "agreement_version"."status" = 'PUBLISHED';--> statement-breakpoint
CREATE INDEX "audit_log_occurred_idx" ON "audit_log" USING btree ("occurred_at" DESC);