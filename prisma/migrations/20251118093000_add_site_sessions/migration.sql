CREATE TABLE "site_sessions" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "user_id" TEXT,
    "last_page" TEXT,
    "ip_hash" TEXT,
    "user_agent" TEXT,
    "first_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "site_sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "site_sessions_session_id_key" ON "site_sessions"("session_id");
CREATE INDEX "site_sessions_user_id_idx" ON "site_sessions"("user_id");
CREATE INDEX "site_sessions_last_seen_at_idx" ON "site_sessions"("last_seen_at");

ALTER TABLE "site_sessions"
  ADD CONSTRAINT "site_sessions_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
