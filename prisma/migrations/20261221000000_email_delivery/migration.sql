CREATE TYPE "EmailTokenPurpose" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

ALTER TABLE "users"
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

UPDATE "users"
SET "emailVerifiedAt" = "createdAt"
WHERE "emailVerifiedAt" IS NULL;

CREATE TABLE "email_action_tokens" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "purpose" "EmailTokenPurpose" NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_action_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "email_action_tokens_tokenHash_key"
  ON "email_action_tokens"("tokenHash");
CREATE UNIQUE INDEX "email_action_tokens_userId_purpose_key"
  ON "email_action_tokens"("userId", "purpose");
CREATE INDEX "email_action_tokens_userId_purpose_createdAt_idx"
  ON "email_action_tokens"("userId", "purpose", "createdAt");
CREATE INDEX "email_action_tokens_expiresAt_idx"
  ON "email_action_tokens"("expiresAt");

ALTER TABLE "email_action_tokens"
  ADD CONSTRAINT "email_action_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
