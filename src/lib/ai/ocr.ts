import "server-only";
import { env } from "@/lib/env";
import { modelId } from "@/lib/ai/provider";
import { ocrHtmlToMarkdown, parseOcrHtml } from "@/lib/ai/ocr-markdown";

export const OCR_MAX_BYTES = 10 * 1024 * 1024; // FR-SOLVE-01
export const OCR_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;

/** Nhận diện định dạng theo magic bytes, không tin đuôi file (NFR-SEC-04). */
export function sniffImageMime(bytes: Uint8Array): (typeof OCR_MIME)[number] | null {
  const b = bytes;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp" && /^(heic|heix|mif1|msf1|hevc)$/.test(ascii(8, 12))) return "image/heic";
  return null;
}

export interface OcrResult {
  html: string;
  markdown: string;
  blocks: ReturnType<typeof parseOcrHtml>;
  latencyMs: number;
  usage?: { inputTokens?: number; outputTokens?: number };
}

/** Gọi Chandra OCR qua LLM proxy. */
export async function ocrImage(bytes: Uint8Array, mime: string, signal?: AbortSignal): Promise<OcrResult> {
  const e = env();
  const started = Date.now();
  const dataUrl = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;

  const res = await fetch(`${e.OPENAI_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${e.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: modelId("ocr"),
      max_tokens: 8000,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "OCR this image to HTML." },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: signal ?? AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    throw new Error(`OCR thất bại: HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const html = data.choices?.[0]?.message?.content ?? "";

  return {
    html,
    markdown: ocrHtmlToMarkdown(html),
    blocks: parseOcrHtml(html),
    latencyMs: Date.now() - started,
    usage: { inputTokens: data.usage?.prompt_tokens, outputTokens: data.usage?.completion_tokens },
  };
}
