ALTER TABLE "admin_users" DROP CONSTRAINT "admin_users_status_check";
UPDATE "admin_users" SET "status" = 'INACTIVE' WHERE "status" = 'DISABLED';
ALTER TABLE "admin_users"
	ADD CONSTRAINT "admin_users_status_check"
	CHECK ("admin_users"."status" IN ('INVITED', 'ACTIVE', 'INACTIVE'));
