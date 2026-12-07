import { consentPending } from "@/lib/account/profile";
import { OCR_MAX_BYTES, ocrImage, sniffImageMime } from "@/lib/ai/ocr";
import { appErrorResponse } from "@/lib/http";
import { limitAiCalls, RateLimitError } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/session";

export const maxDuration = 60;

function error(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/**
 * POST multipart/form-data, trường `image`. Trả về Markdown của đề (FR-SOLVE-02).
 * Học sinh dưới 16 tuổi chưa có phụ huynh đồng ý: chưa được gửi ảnh (chế độ hạn chế, FR-AUTH-06).
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return error(401, "unauthenticated", "Bạn cần đăng nhập.");
  if (!user.profile) return error(403, "onboarding_required", "Bạn cần hoàn thành hồ sơ học tập trước.");
  if (consentPending(user.profile)) {
    return error(403, "consent_required", "Cần bố mẹ đồng ý trước khi gửi ảnh. Bạn vẫn có thể gõ đề bài nhé.");
  }

  try {
    await limitAiCalls(user.id);
  } catch (e) {
    if (e instanceof RateLimitError) return appErrorResponse(e);
    throw e;
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) {
    return error(400, "missing_image", "Thiếu ảnh (trường 'image').");
  }
  if (file.size > OCR_MAX_BYTES) {
    return error(413, "too_large", "Ảnh vượt quá 10 MB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImageMime(bytes);
  if (!mime) {
    return error(415, "unsupported_type", "Chỉ hỗ trợ ảnh JPG, PNG, WebP, HEIC.");
  }

  try {
    const result = await ocrImage(bytes, mime);
    if (!result.markdown) {
      return error(422, "no_text", "Không đọc được chữ trong ảnh. Hãy chụp lại rõ hơn hoặc gõ đề.");
    }
    return Response.json(result);
  } catch (e) {
    console.error("[ocr]", e);
    return error(502, "ocr_failed", "Không đọc được ảnh lúc này, vui lòng thử lại.");
  }
}
