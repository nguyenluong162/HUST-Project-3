/**
 * Chuyển HTML của Chandra OCR sang Markdown + LaTeX (SRS mục 8.3).
 *
 * Đầu vào mẫu:
 *   <div data-bbox="24 145 487 282" data-label="Section-Header"><h3>Bài 3</h3></div>
 *   <div data-label="Equation-Block"><math display="block">x + y = 10</math></div>
 *
 * Hàm thuần, không phụ thuộc server, để kiểm thử dễ dàng.
 */

export interface OcrBlock {
  label: string;
  bbox?: [number, number, number, number];
  markdown: string;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function decode(s: string) {
  return s
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

function convertTable(html: string) {
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) =>
    [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
      inline(c[1]).replace(/\|/g, "\\|").replace(/\n+/g, " ").trim(),
    ),
  );
  if (rows.length === 0) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array(width - r.length).fill("")];
  const [head, ...body] = rows.map(pad);
  return [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...body.map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");
}

/** Chuyển phần nội dung trong một khối (không chứa div khối). */
function inline(html: string): string {
  return decode(
    html
      .replace(/<math[^>]*display="block"[^>]*>([\s\S]*?)<\/math>/gi, (_, t) => `\n$$\n${decode(t).trim()}\n$$\n`)
      .replace(/<math[^>]*>([\s\S]*?)<\/math>/gi, (_, t) => `$${decode(t).trim()}$`)
      .replace(/<table[\s\S]*?<\/table>/gi, (t) => `\n${convertTable(t)}\n`)
      .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `${"#".repeat(Number(n))} ${t.trim()}\n`)
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `- ${t.trim()}\n`)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<(b|strong)>([\s\S]*?)<\/\1>/gi, "**$2**")
      .replace(/<(i|em)>([\s\S]*?)<\/\1>/gi, "*$2*")
      .replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, "[Hình: $1]")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseOcrHtml(html: string): OcrBlock[] {
  const blocks: OcrBlock[] = [];
  const re = /<div([^>]*data-label="([^"]+)"[^>]*)>([\s\S]*?)<\/div>(?=\s*(?:<div[^>]*data-label=|$))/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const bboxMatch = /data-bbox="([\d.\s]+)"/.exec(m[1]);
    const nums = bboxMatch?.[1].trim().split(/\s+/).map(Number);
    blocks.push({
      label: m[2],
      bbox: nums?.length === 4 ? (nums as OcrBlock["bbox"]) : undefined,
      markdown: inline(m[3]),
    });
  }
  // Không có khối data-label nào: coi cả chuỗi là một khối văn bản.
  if (blocks.length === 0 && html.trim()) {
    blocks.push({ label: "Text", markdown: inline(html) });
  }
  return blocks.filter((b) => b.markdown);
}

export function ocrHtmlToMarkdown(html: string) {
  return parseOcrHtml(html)
    .filter((b) => !/^(Page-Header|Page-Footer)$/i.test(b.label))
    .map((b) => b.markdown)
    .join("\n\n");
}
