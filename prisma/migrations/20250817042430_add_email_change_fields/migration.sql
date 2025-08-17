-- AlterTable
ALTER TABLE "public"."user_accounts" ADD COLUMN     "emailChangeToken" TEXT,
ADD COLUMN     "emailChangeTokenExpires" TIMESTAMP(3),
ADD COLUMN     "pendingEmailChange" TEXT;
