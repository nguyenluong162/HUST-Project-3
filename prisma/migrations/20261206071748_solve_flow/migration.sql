-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "meta" JSONB;

-- AlterTable
ALTER TABLE "SolveSession" ADD COLUMN     "topicLabel" TEXT;
