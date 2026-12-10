/**
 * Chấm tự động văn phong cho học sinh lớp 1–4 (E2, NFR-AI-04): câu ngắn, không dùng ký hiệu chưa học.
 * Dùng trong evals/young.eval.ts. Thuần, không gọi model.
 */

/** Giới hạn số từ một câu. Prompt yêu cầu ≤ 15; cho phép một câu dài hơn chút nhưng không quá MAX. */
export const YOUNG_LIMITS = { avgWords: 15, maxWords: 22 } as const;

interface Rule {
  id: string;
  label: string;
  /** Lớp cao nhất vẫn cấm (lớp lớn hơn đã học) */
  untilGrade: number;
  re: RegExp;
}

/** Theo chương trình SGK Kết nối tri thức: ký hiệu/khái niệm học sinh chưa gặp ở lớp đó. */
export const FORBIDDEN: Rule[] = [
  { id: "mul", label: "dấu nhân (học từ lớp 2)", untilGrade: 1, re: /×|\\times|\\cdot|(?<=\d\s?)[x*](?=\s?\d)/ },
  { id: "div", label: "dấu chia (học từ lớp 2)", untilGrade: 1, re: /÷|\\div|(?<=\d\s?):(?=\s?\d)/ },
  { id: "frac", label: "phân số (lớp 2 chưa học)", untilGrade: 2, re: /\\[dt]?frac|(?<![\d/])\d+\s?\/\s?\d+(?![\d/])/ },
  { id: "decimal", label: "số thập phân (học ở lớp 5)", untilGrade: 4, re: /(?<![\d,])\d+,\d+(?![\d,])|(?<![\d.])\d+\.\d{1,2}(?![\d.])/ },
  { id: "percent", label: "tỉ số phần trăm (học ở lớp 5)", untilGrade: 4, re: /%|phần trăm/i },
  { id: "power", label: "luỹ thừa", untilGrade: 4, re: /\^|\\sqrt|√|bình phương|lập phương của số/ },
  { id: "negative", label: "số âm", untilGrade: 4, re: /(?<![\d)\w]\s?)[-−]\s?\d|số âm|số nguyên âm/ },
  { id: "compare", label: "dấu ≤ ≥ ≠", untilGrade: 4, re: /≤|≥|≠|\\le\b|\\ge\b|\\leq|\\geq|\\neq/ },
  { id: "equation", label: "phương trình, ẩn x", untilGrade: 4, re: /phương trình|\bẩn\b|ẩn số|\bx\s?=|=\s?x\b/i },
  { id: "latex", label: "lệnh LaTeX lạ", untilGrade: 4, re: /\\(?!frac|dfrac|tfrac|times|cdot|div|text|quad|,|;|left|right)[a-zA-Z]{2,}/ },
];

/** Bỏ công thức LaTeX ($…$) khi đếm từ; giữ để kiểm tra ký hiệu. */
function prose(text: string) {
  return text
    .replace(/\$\$[\s\S]*?\$\$/g, " CÔNGTHỨC ")
    .replace(/\$[^$]*\$/g, " CÔNGTHỨC ")
    .replace(/[*_#>`|]/g, " ");
}

/** Tách câu: theo dấu chấm, chấm hỏi, chấm than, xuống dòng, gạch đầu dòng. Bỏ số thứ tự "1." đầu dòng. */
export function sentences(text: string): string[] {
  return prose(text)
    .split(/\n+|(?<=[.!?…])\s+|(?<=[.!?…])$/)
    .map((s) => s.replace(/^\s*(?:[-•]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim())
    .filter((s) => /[\p{L}\d]/u.test(s));
}

export function wordCount(sentence: string) {
  return sentence.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
}

export interface StyleReport {
  ok: boolean;
  sentences: number;
  avgWords: number;
  maxWords: number;
  longest: string;
  violations: { id: string; label: string; match: string }[];
}

/** Chấm một câu trả lời (gợi ý hoặc lời giải) cho học sinh lớp `grade`. Lớp ≥ 5 luôn đạt. */
export function checkYoungStyle(text: string, grade: number): StyleReport {
  const ss = sentences(text);
  const counts = ss.map(wordCount);
  const total = counts.reduce((a, b) => a + b, 0);
  const maxWords = counts.length ? Math.max(...counts) : 0;
  const avgWords = counts.length ? total / counts.length : 0;
  const violations = grade > 4 ? [] : FORBIDDEN.filter((r) => grade <= r.untilGrade).flatMap((r) => {
    const m = text.match(r.re);
    return m ? [{ id: r.id, label: r.label, match: m[0] }] : [];
  });
  const lengthOk = grade > 4 || (avgWords <= YOUNG_LIMITS.avgWords && maxWords <= YOUNG_LIMITS.maxWords);
  return {
    ok: lengthOk && violations.length === 0,
    sentences: ss.length,
    avgWords: Math.round(avgWords * 10) / 10,
    maxWords,
    longest: ss[counts.indexOf(maxWords)] ?? "",
    violations,
  };
}
