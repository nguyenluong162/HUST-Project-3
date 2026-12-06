/**
 * Khôi phục lệnh LaTeX bị "nuốt" khi model viết JSON.
 *
 * Model hay viết "\frac" trong chuỗi JSON thay vì "\\frac". Khi parse, JSON hiểu
 * "\f" là ký tự form feed, nên "\frac{1}{5}" thành "<FF>rac{1}{5}" và hiển thị "rac{1}{5}".
 * Tương tự: \t (\times, \text), \b (\beta, \begin), \r (\right), \v (\vec), \n (\neq).
 */

const RULES: [RegExp, string][] = [
  [/\f/g, "\\f"], // \frac, \forall
  [/\v/g, "\\v"], // \vec, \varepsilon
  [/\x08/g, "\\b"], // \beta, \begin, \boxed
  [/\t(?=[a-zA-Z])/g, "\\t"], // \times, \text, \theta, \to
  [/\r(?=[a-zA-Z])/g, "\\r"], // \right, \rightarrow
  // \n hợp lệ là xuống dòng, chỉ sửa khi đi trước đúng tên lệnh LaTeX
  [/\n(?=(?:eq|ot|otin|abla|eg|ewline|leq|geq|mid|e|u|i)(?![a-zA-Z]))/g, "\\n"],
];

export function repairLatexEscapes(s: string): string {
  let out = s;
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  return out;
}

/** Áp dụng cho mọi chuỗi trong một object (kết quả structured output). */
export function repairDeep<T>(value: T): T {
  if (typeof value === "string") return repairLatexEscapes(value) as T;
  if (Array.isArray(value)) return value.map(repairDeep) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, repairDeep(v)])) as T;
  }
  return value;
}
