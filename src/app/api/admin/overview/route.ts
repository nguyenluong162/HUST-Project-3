import { connection } from "next/server";
import { adminOverview } from "@/lib/admin/overview";
import { requireAdminApi } from "@/lib/admin/guard";
import { handle } from "@/lib/http";

/** Số liệu tổng quan cho quản trị. Chỉ vai trò admin (401/403 với người khác). */
export async function GET() {
  await connection();
  return handle(async () => {
    await requireAdminApi();
    return Response.json(await adminOverview());
  });
}
