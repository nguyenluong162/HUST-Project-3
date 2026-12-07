-- AlterTable
ALTER TABLE "OutboundEmail" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "error" TEXT,
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'other',
ADD COLUMN     "providerMessageId" TEXT,
ADD COLUMN     "sentAt" TIMESTAMP(3),
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'queued';

-- CreateIndex
CREATE INDEX "OutboundEmail_status_createdAt_idx" ON "OutboundEmail"("status", "createdAt");


-- Email cũ chỉ được ghi log, chưa từng gửi thật
UPDATE "OutboundEmail" SET "status" = 'logged', "kind" = 'parent_consent' WHERE "subject" LIKE '%xin phép dùng Gia sư Toán AI';
UPDATE "OutboundEmail" SET "status" = 'logged' WHERE "status" = 'queued';
