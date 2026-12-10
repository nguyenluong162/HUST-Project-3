import { connection } from "next/server";

/**
 * Kiểm tra sống cho Docker HEALTHCHECK (F2): chỉ xác nhận server còn trả lời.
 * Không gọi LLM proxy hay CSDL, để proxy chập chờn không làm container bị coi là hỏng và khởi động lại.
 * Kiểm tra đầy đủ (proxy + CSDL) ở /api/health.
 */
export async function GET() {
  await connection();
  return Response.json({ ok: true });
}
