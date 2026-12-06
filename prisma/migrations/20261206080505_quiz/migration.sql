/*
  Warnings:

  - Added the required column `topicLabel` to the `Quiz` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "reportReason" TEXT;

-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN     "timeLimitS" INTEGER,
ADD COLUMN     "topicLabel" TEXT NOT NULL;
