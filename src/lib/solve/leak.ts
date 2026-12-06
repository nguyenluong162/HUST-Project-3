/**
 * Phát hiện gợi ý lộ đáp án cuối (FR-SOLVE-07, NFR-AI-01).
 *
 * Ý tưởng: lấy các "con số đáp án" trong final_answer mà KHÔNG có sẵn trong đề,
 * rồi tìm chúng trong gợi ý. Số có từ 2 ký tự trở lên chỉ cần xuất hiện đứng riêng;
 * số 1 chữ số dễ trùng ("bước 1") nên chỉ tính khi đi sau "=", "là", "bằng", ":".
 * Đáp án không có số: so khớp nguyên cụm đã chuẩn hoá.
 */

const NUMBER = /\d+(?:[.,]\d+)*(?:\/\d+(?:[.,]\d+)*)?/g;

/** Chuẩn hoá LaTeX và khoảng trắng để so khớp. */
export function normalizeMath(s: string) {
  return s
    .replace(/\\[dt]?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "$1/$2")
    .replace(/\\(left|right|,|;|!|quad|qquad)/g, "")
    .replace(/\\cdot|\\times/g, "×")
    .replace(/\\div/g, ":")
    .replace(/[${}]/g, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

function numbersIn(s: string) {
  return new Set(normalizeMath(s).match(NUMBER) ?? []);
}

export interface AnswerKey {
  tokens: string[];
  phrase: string | null; // dùng khi đáp án không có số
}

export function answerKey(finalAnswer: string, problemText: string): AnswerKey {
  const inProblem = numbersIn(problemText);
  const tokens = [...numbersIn(finalAnswer)].filter((t) => !inProblem.has(t));
  const phrase = normalizeMath(finalAnswer);
  return {
    tokens,
    phrase: numbersIn(finalAnswer).size === 0 && phrase.length >= 4 ? phrase : null,
  };
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenPattern(t: string) {
  const core = escapeRe(t);
  // không dính vào số khác: 27 không khớp trong 270 hay 2,7
  const standalone = `(?<![\\d.,/])${core}(?![\\d]|[.,/]\\d)`;
  if (t.length >= 2) return new RegExp(standalone, "g");
  return new RegExp(`(?:=|\\blà|\\bbằng|:)\\s*${standalone}`, "gi");
}

/** Trả về các token đáp án bị lộ trong `text`. */
export function findLeaks(text: string, key: AnswerKey): string[] {
  const norm = normalizeMath(text);
  const leaks = key.tokens.filter((t) => tokenPattern(t).test(norm));
  if (key.phrase && norm.includes(key.phrase)) leaks.push(key.phrase);
  return leaks;
}

/** Che các con số bị lộ (dùng khi đã thử sinh lại mà vẫn lộ). */
export function maskLeaks(text: string, leaks: string[]) {
  let out = text;
  for (const t of leaks) {
    if (/\d/.test(t)) {
      out = out.replace(new RegExp(`(?<![\\d.,/])${escapeRe(t)}(?![\\d]|[.,/]\\d)`, "g"), "…");
    }
  }
  return out;
}

/** Học sinh có nêu đáp án trong bài làm không (dùng để kiểm tra lại "reached_final_answer" của model). */
export function mentionsAnswer(text: string, key: AnswerKey) {
  const norm = normalizeMath(text);
  if (key.phrase) return norm.includes(key.phrase);
  if (key.tokens.length === 0) return true; // không có gì để đối chiếu: tin model
  return key.tokens.some((t) =>
    new RegExp(`(?<![\\d.,/])${escapeRe(t)}(?![\\d]|[.,/]\\d)`).test(norm),
  );
}
