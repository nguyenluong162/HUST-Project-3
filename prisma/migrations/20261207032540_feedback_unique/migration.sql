-- AlterTable
ALTER TABLE "Feedback" ADD COLUMN     "reason" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Feedback_rating_createdAt_idx" ON "Feedback"("rating", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_userId_targetType_targetId_key" ON "Feedback"("userId", "targetType", "targetId");

