/** Đề có LaTeX → dòng chữ ngắn để liệt kê ($\frac{2}{3}$ → 2/3). */
export function plainProblem(md: string) {
  return md
    .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
    .replace(/\\(cdot|times)/g, "·")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[$\\{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
