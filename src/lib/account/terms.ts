/**
 * Điều khoản sử dụng và chính sách quyền riêng tư (A3, NFR-SEC-07).
 * Đổi nội dung văn bản ở /dieu-khoan hoặc /quyen-rieng-tu thì tăng TERMS_VERSION:
 * người dùng đã đồng ý bản cũ sẽ được hỏi lại ở /bat-dau.
 */
export const TERMS_VERSION = "2026-12-10";

/** Văn bản đang là bản nháp, chờ pháp lý duyệt (ROADMAP D3). Duyệt xong thì đặt false. */
export const TERMS_DRAFT = true;

export function hasAcceptedTerms(version: string | null | undefined) {
  return version === TERMS_VERSION;
}
