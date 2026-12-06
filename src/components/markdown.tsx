import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

/**
 * Phân số trong dòng ($\frac{a}{b}$) KaTeX vẽ cỡ nhỏ (text style): tử, mẫu và gạch phân số dính nhau,
 * khó đọc với học sinh. Đổi sang \dfrac để luôn hiện cỡ đầy đủ như trong SGK.
 * \dfrac, \tfrac giữ nguyên (đứng trước "frac" là chữ, không phải dấu "\").
 */
export function displayFractions(md: string) {
  return md.replace(/\\frac(?![a-zA-Z])/g, "\\dfrac");
}

/** Hiển thị Markdown + LaTeX ($...$, $$...$$) từ model. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-tutor">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {displayFractions(children)}
      </ReactMarkdown>
    </div>
  );
}
