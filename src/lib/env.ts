import "server-only";
import { z } from "zod";

const schema = z
  .object({
    OPENAI_BASE_URL: z.url(),
    OPENAI_API_KEY: z.string().min(1),
    MODEL_FAST: z.string().default("gemma-latency"),
    MODEL_PLAN: z.string().default("vtllm/gemma-4-26b-plan"),
    MODEL_HINT: z.string().default("vtllm/gemma-4-26b-hint"),
    MODEL_RESPONSE: z.string().default("vtllm/gemma-4-26b-response"),
    MODEL_TOOL: z.string().default("vtllm/gemma-4-26b"),
    MODEL_OCR: z.string().default("vtllm/chandra-ocr-2"),
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
    // Email: "log" chỉ ghi vào bảng OutboundEmail (dev, CI); "smtp" gửi thật qua SMTP_URL
    EMAIL_TRANSPORT: z.enum(["log", "smtp"]).default("log"),
    SMTP_URL: z.string().optional(),
    EMAIL_FROM: z.string().min(3).default("Gia sư Toán AI <no-reply@localhost>"),
  })
  .refine((e) => e.EMAIL_TRANSPORT !== "smtp" || /^smtps?:\/\//.test(e.SMTP_URL ?? ""), {
    path: ["SMTP_URL"],
    message: "EMAIL_TRANSPORT=smtp cần SMTP_URL dạng smtp(s)://user:pass@host:port",
  });

let cached: z.infer<typeof schema> | undefined;

/** Đọc và kiểm tra biến môi trường (chỉ phía server). Đọc lười để `next build` không cần đủ biến. */
export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}
