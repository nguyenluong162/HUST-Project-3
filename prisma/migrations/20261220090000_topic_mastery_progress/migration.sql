-- Tiến độ theo bài tăng dần qua nhiều lần luyện, có mốc trần theo độ khó (src/lib/mastery/core.ts).
-- Sau khi áp dụng, chạy `npm run mastery:rebuild` để tính lại từ lịch sử.
ALTER TABLE "TopicMastery"
  ADD COLUMN "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "sessions" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "daySessions" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastAt" TIMESTAMP(3),
  ADD COLUMN "last" JSONB;
