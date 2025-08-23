/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `users` will be added. If there are existing duplicate values, this will fail.
*/

-- Step 1: Add email column as nullable first
ALTER TABLE "public"."users" ADD COLUMN "email" TEXT;

-- Step 2: Update existing users with email from auth.users (this will be done manually)
-- UPDATE "public"."users" SET "email" = (SELECT email FROM auth.users WHERE auth.users.id = users.id);

-- Step 3: Make email column NOT NULL after data is populated
ALTER TABLE "public"."users" ALTER COLUMN "email" SET NOT NULL;

-- Step 4: Add unique constraint
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");
