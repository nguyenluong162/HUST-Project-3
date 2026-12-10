-- CreateTable
CREATE TABLE "ServerError" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fingerprint" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "digest" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "routePath" TEXT NOT NULL,
    "routeType" TEXT NOT NULL,

    CONSTRAINT "ServerError_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServerError_createdAt_idx" ON "ServerError"("createdAt");

-- CreateIndex
CREATE INDEX "ServerError_fingerprint_createdAt_idx" ON "ServerError"("fingerprint", "createdAt");
