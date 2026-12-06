import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "@/lib/env";

/** Vai trò model theo SRS mục 2.4. Hành vi khác nhau do system prompt; tên riêng để tách log và hạn mức. */
export type ModelRole = "fast" | "plan" | "hint" | "response" | "tool";

function provider() {
  const e = env();
  return createOpenAICompatible({
    name: "llm-proxy",
    baseURL: e.OPENAI_BASE_URL,
    apiKey: e.OPENAI_API_KEY,
    includeUsage: true,
    // Không dùng json_schema (constrained decoding): với prompt dài, vLLM hay kẹt vòng lặp khoảng trắng
    // tới hết max_tokens (~50% lỗi khi thử ngày 06/12/2026). Dùng json_object + schema trong prompt
    // (xem jsonInstruction) + Zod kiểm tra: 16/16 đạt và nhanh hơn.
    supportsStructuredOutputs: false,
  });
}

export function modelId(role: ModelRole | "ocr") {
  const e = env();
  return {
    fast: e.MODEL_FAST,
    plan: e.MODEL_PLAN,
    hint: e.MODEL_HINT,
    response: e.MODEL_RESPONSE,
    tool: e.MODEL_TOOL,
    ocr: e.MODEL_OCR,
  }[role];
}

export function model(role: ModelRole) {
  return provider()(modelId(role));
}
