import "server-only";
import { groupByChapter } from "@/lib/curriculum/parse";
import { listTopics } from "@/lib/curriculum/service";
import { db } from "@/lib/db";
import {
  applyEvidence,
  masteryLevel,
  quizEvidence,
  solveEvidence,
  suggestedDifficulty,
  toPractice,
  type Evidence,
  type LastPractice,
  type MasteryLevel,
  type MasteryState,
  type QuizDifficulty,
  EMPTY_STATE as EMPTY,
} from "./core";
import type { Prisma } from "@/generated/prisma/client";

const STATE_SELECT = {
  score: true,
  evidence: true,
  progress: true,
  sessions: true,
  daySessions: true,
  lastAt: true,
  last: true,
} as const;

type StateRow = Omit<MasteryState, "last"> & { last: Prisma.JsonValue };

function toState(r: StateRow): MasteryState {
  return { ...r, last: (r.last ?? null) as LastPractice | null };
}

/**
 * Ghi mức thành thạo (FR-PROG-02) sau mỗi lần làm trắc nghiệm hoặc kết thúc một bài giải.
 * Lỗi ở đây không được làm hỏng việc chính (nộp bài, giải bài): chỉ ghi log.
 */
async function record(userId: string, evidence: Evidence[]) {
  if (!evidence.length) return;
  const at = new Date();
  await db().$transaction(async (tx) => {
    for (const e of evidence) {
      const where = { userId_topicId: { userId, topicId: e.topicId } };
      const prev = await tx.topicMastery.findUnique({ where, select: STATE_SELECT });
      const { last, ...next } = applyEvidence(prev && toState(prev), e, at);
      const data = { ...next, last: last as Prisma.InputJsonValue };
      await tx.topicMastery.upsert({ where, create: { userId, topicId: e.topicId, ...data }, update: data });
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
  quiz: {
    topicId: string | null;
    difficulty: string;
    questions: { topicId: string | null; answerIndex: number; hiddenAt: Date | null }[];
  },
  answers: number[],
) {
  const questions = quiz.questions.map((q) => ({ topicId: q.topicId, answerIndex: q.answerIndex, removed: q.hiddenAt !== null }));
  return safely("quiz", () => record(userId, quizEvidence(quiz, questions, answers)));
}

/** Gọi đúng một lần khi phiên chuyển từ "open" sang "solved" hoặc "revealed". */
export function recordSolveOutcome(
  userId: string,
  session: { topicId: string | null; status: "solved" | "revealed"; hintsUsed: number },
) {
  const e = solveEvidence(session);
  return safely("solve", () => record(userId, e ? [e] : []));
}

// ---------- Trang Tiến độ (/tien-do) ----------

export interface LessonProgress extends MasteryState {
  id: string;
  lessonNo: number;
  title: string;
  chapter: string;
  level: MasteryLevel;
}

export interface GradeProgress {
  grade: number;
  /** Các lớp có thể xem: lớp trong hồ sơ và mọi lớp đã có dữ liệu, tăng dần */
  grades: number[];
  chapters: { chapter: string; lessons: LessonProgress[] }[];
  /** Tối đa 3 bài nên luyện của lớp này: đang sai nhiều trước, rồi bài chưa Vững (FR-PROG-02) */
  toPractice: LessonProgress[];
  practiced: number;
  mastered: number;
  total: number;
}

/** Mức thành thạo theo chương/bài của một lớp. Bài admin đã ẩn không hiện. */
export async function gradeProgress(userId: string, grade: number, profileGrade: number): Promise<GradeProgress> {
  const [topics, rows] = await Promise.all([
    listTopics([grade]),
    db().topicMastery.findMany({
      where: { userId },
      select: { topicId: true, ...STATE_SELECT, topic: { select: { grade: true } } },
    }),
  ]);
  const byTopic = new Map(rows.map((r) => [r.topicId, r]));
  const lessons: LessonProgress[] = topics.map((t) => {
    const r = byTopic.get(t.id);
    const m = r ? toState(r) : EMPTY;
    return { id: t.id, lessonNo: t.lessonNo, title: t.title, chapter: t.chapter, ...m, level: masteryLevel(m) };
  });
  const grades = [...new Set([profileGrade, ...rows.filter((r) => r.sessions > 0).map((r) => r.topic.grade)])].sort((a, b) => a - b);
  return {
    grade,
    grades,
    chapters: groupByChapter(lessons).map((c) => ({ chapter: c.chapter, lessons: c.topics })),
    toPractice: toPractice(lessons),
    practiced: lessons.filter((l) => l.sessions > 0).length,
    mastered: lessons.filter((l) => l.level === "vung").length,
    total: lessons.length,
  };
}

// ---------- Gợi ý luyện ở trang chủ (FR-PROG-03) ----------

export interface PracticeSuggestion extends MasteryState {
  topicId: string;
  lessonNo: number;
  title: string;
  level: MasteryLevel;
  difficulty: QuizDifficulty;
}

/**
 * Bài nên luyện hôm nay ở lớp này: bài đang làm sai nhiều, không có thì bài đã luyện mà tiến độ thấp nhất, chưa Vững.
 * Không có thì null (học sinh mới, hoặc mọi bài đã luyện đều Vững): trang chủ không hiện gì.
 */
export async function practiceSuggestion(userId: string, grade: number): Promise<PracticeSuggestion | null> {
  const rows = await db().topicMastery.findMany({
    where: { userId, sessions: { gt: 0 }, topic: { grade, hiddenAt: null } },
    select: { topicId: true, ...STATE_SELECT, topic: { select: { lessonNo: true, title: true } } },
  });
  const pick = toPractice(rows.map((r) => ({ ...r, ...toState(r) })), 1)[0];
  if (!pick) return null;
  return {
    ...toState(pick),
    topicId: pick.topicId,
    lessonNo: pick.topic.lessonNo,
    title: pick.topic.title,
    level: masteryLevel(pick),
    difficulty: suggestedDifficulty(pick),
  };
}
