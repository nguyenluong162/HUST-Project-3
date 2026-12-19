import "server-only";
import { groupByChapter } from "@/lib/curriculum/parse";
import { listTopics } from "@/lib/curriculum/service";
import { db } from "@/lib/db";
import { applyEvidence, masteryLevel, quizEvidence, solveEvidence, suggestedDifficulty, weakest, type Evidence, type MasteryLevel, type QuizDifficulty } from "./core";

/**
 * Ghi mức thành thạo (FR-PROG-02) sau mỗi lần làm trắc nghiệm hoặc kết thúc một bài giải.
 * Lỗi ở đây không được làm hỏng việc chính (nộp bài, giải bài): chỉ ghi log.
 */
async function record(userId: string, evidence: Evidence[]) {
  if (!evidence.length) return;
  await db().$transaction(async (tx) => {
    for (const e of evidence) {
      const prev = await tx.topicMastery.findUnique({
        where: { userId_topicId: { userId, topicId: e.topicId } },
        select: { score: true, evidence: true },
      });
      const next = applyEvidence(prev, e.value, e.weight);
      await tx.topicMastery.upsert({
        where: { userId_topicId: { userId, topicId: e.topicId } },
        create: { userId, topicId: e.topicId, ...next },
        update: next,
      });
    }
  });
}

async function safely(label: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    console.error(`[mastery] ${label}`, e);
  }
}

export function recordQuizAttempt(
  userId: string,
  quiz: { topicId: string | null; questions: { topicId: string | null; answerIndex: number; hiddenAt: Date | null }[] },
  answers: number[],
) {
  const questions = quiz.questions.map((q) => ({ topicId: q.topicId, answerIndex: q.answerIndex, removed: q.hiddenAt !== null }));
  return safely("quiz", () => record(userId, quizEvidence(quiz.topicId, questions, answers)));
}

/** Gọi đúng một lần khi phiên chuyển từ "open" sang "solved" hoặc "revealed". */
export function recordSolveOutcome(
  userId: string,
  session: { topicId: string | null; status: "solved" | "revealed"; hintsUsed: number },
) {
  const e = solveEvidence(session);
  return safely("solve", () => record(userId, e ? [e] : []));
}

export interface TopicMasteryView {
  topicId: string;
  grade: number;
  chapter: string;
  lessonNo: number;
  title: string;
  score: number;
  evidence: number;
  updatedAt: Date;
}

/** Mức thành thạo của học sinh ở mọi bài đã có bằng chứng (bài admin đã ẩn vẫn hiện, vì là lịch sử của học sinh). */
export async function listMastery(userId: string): Promise<TopicMasteryView[]> {
  const rows = await db().topicMastery.findMany({
    where: { userId },
    include: { topic: { select: { grade: true, chapter: true, lessonNo: true, title: true } } },
    orderBy: [{ topic: { grade: "asc" } }, { topic: { lessonNo: "asc" } }],
  });
  return rows.map((r) => ({
    topicId: r.topicId,
    grade: r.topic.grade,
    chapter: r.topic.chapter,
    lessonNo: r.topic.lessonNo,
    title: r.topic.title,
    score: r.score,
    evidence: r.evidence,
    updatedAt: r.updatedAt,
  }));
}

/** FR-PROG-02: 3 bài yếu nhất (đủ bằng chứng). */
export async function weakestTopics(userId: string, n = 3): Promise<TopicMasteryView[]> {
  return weakest(await listMastery(userId), n);
}

// ---------- Trang Tiến độ (/tien-do) ----------

export interface LessonProgress {
  id: string;
  lessonNo: number;
  title: string;
  chapter: string;
  score: number | null;
  evidence: number;
  level: MasteryLevel;
}

export interface GradeProgress {
  grade: number;
  /** Các lớp có thể xem: lớp trong hồ sơ và mọi lớp đã có dữ liệu, tăng dần */
  grades: number[];
  chapters: { chapter: string; lessons: LessonProgress[] }[];
  /** Tối đa 3 bài yếu nhất của lớp này, đủ bằng chứng (FR-PROG-02) */
  weakest: LessonProgress[];
  practiced: number;
  total: number;
}

/** Mức thành thạo theo chương/bài của một lớp. Bài admin đã ẩn không hiện. */
export async function gradeProgress(userId: string, grade: number, profileGrade: number): Promise<GradeProgress> {
  const [topics, rows] = await Promise.all([
    listTopics([grade]),
    db().topicMastery.findMany({
      where: { userId },
      select: { topicId: true, score: true, evidence: true, topic: { select: { grade: true } } },
    }),
  ]);
  const byTopic = new Map(rows.map((r) => [r.topicId, r]));
  const lessons: LessonProgress[] = topics.map((t) => {
    const m = byTopic.get(t.id);
    return {
      id: t.id,
      lessonNo: t.lessonNo,
      title: t.title,
      chapter: t.chapter,
      score: m ? m.score : null,
      evidence: m?.evidence ?? 0,
      level: masteryLevel(m),
    };
  });
  const grades = [...new Set([profileGrade, ...rows.filter((r) => r.evidence > 0).map((r) => r.topic.grade)])].sort((a, b) => a - b);
  return {
    grade,
    grades,
    chapters: groupByChapter(lessons).map((c) => ({ chapter: c.chapter, lessons: c.topics })),
    weakest: weakest(lessons.map((l) => ({ ...l, score: l.score ?? 0 }))).filter((l) => l.level === "can-luyen" || l.level === "kha"),
    practiced: lessons.filter((l) => l.evidence > 0).length,
    total: lessons.length,
  };
}

// ---------- Gợi ý luyện ở trang chủ (FR-PROG-03) ----------

export interface PracticeSuggestion {
  topicId: string;
  lessonNo: number;
  title: string;
  score: number;
  level: MasteryLevel;
  difficulty: QuizDifficulty;
}

/**
 * Bài nên luyện hôm nay: bài yếu nhất của lớp này mà học sinh đã luyện đủ để đánh giá, chưa vững.
 * Không có thì null (học sinh mới, hoặc mọi bài đều vững): trang chủ không hiện gì.
 */
export async function practiceSuggestion(userId: string, grade: number): Promise<PracticeSuggestion | null> {
  const rows = await db().topicMastery.findMany({
    where: { userId, topic: { grade, hiddenAt: null } },
    select: { topicId: true, score: true, evidence: true, topic: { select: { lessonNo: true, title: true } } },
  });
  const pick = weakest(rows, 1)[0];
  if (!pick) return null;
  const level = masteryLevel(pick);
  if (level === "vung") return null;
  return {
    topicId: pick.topicId,
    lessonNo: pick.topic.lessonNo,
    title: pick.topic.title,
    score: pick.score,
    level,
    difficulty: suggestedDifficulty(pick.score),
  };
}
