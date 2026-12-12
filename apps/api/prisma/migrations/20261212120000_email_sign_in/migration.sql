ALTER TABLE "User" ALTER COLUMN "googleId" DROP NOT NULL;

CREATE TABLE "EmailSignInToken" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "redirectPath" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailSignInToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmailSignInToken_tokenHash_key" ON "EmailSignInToken"("tokenHash");

CREATE INDEX "EmailSignInToken_email_idx" ON "EmailSignInToken"("email");

INSERT INTO "SystemParameters" (id, type, scope, value, "updatedAt") VALUES
  ('signin_senderemail', 'art.signin.senderemail', 'ART', 'noreply@hatohui.com', now()),
  ('signin_sendername', 'art.signin.sendername', 'ART', 'Art - Hatohui', now())
ON CONFLICT ("type", "scope") DO NOTHING;
