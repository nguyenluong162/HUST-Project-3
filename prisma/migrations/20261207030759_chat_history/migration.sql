-- DropIndex
DROP INDEX "Conversation_userId_createdAt_idx";

-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Conversation_userId_updatedAt_idx" ON "Conversation"("userId", "updatedAt");

-- Tìm lịch sử hỏi đáp không phân biệt dấu ("phan so" khớp "phân số"), FR-CHAT-03
CREATE EXTENSION IF NOT EXISTS unaccent;
