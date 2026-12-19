-- FR-PROG-02: mức thành thạo theo bài. Bảng đang rỗng (chưa có code nào ghi); dữ liệu cũ tính lại bằng
-- `npm run mastery:rebuild` sau khi migrate.
-- AlterTable
ALTER TABLE "TopicMastery" ADD COLUMN     "evidence" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "TopicMastery_userId_score_idx" ON "TopicMastery"("userId", "score");
