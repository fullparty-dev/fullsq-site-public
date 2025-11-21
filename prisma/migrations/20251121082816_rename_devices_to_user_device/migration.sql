-- AlterTable
-- devicesカラムをuserDeviceにリネーム
ALTER TABLE "public"."users" 
  RENAME COLUMN "devices" TO "userDevice";

