import { connection } from "next/server";
import { quotaSummary } from "@/lib/billing/quota";
import { handle } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

/** Gói và số lượt đã dùng hôm nay. */
export async function GET() {
  await connection(); // luôn chạy lúc request (đọc cookie phiên), không prerender
  return handle(async () => {
    const user = await requireApiUser();
    return Response.json(await quotaSummary(user.id));
  });
}
