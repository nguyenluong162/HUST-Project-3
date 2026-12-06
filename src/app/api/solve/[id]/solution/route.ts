import { currentUserId } from "@/lib/guest";
import { handle, jsonError } from "@/lib/http";
import { streamSolution } from "@/lib/solve/service";

export const maxDuration = 60;

/** Lời giải đầy đủ, stream dạng text (FR-SOLVE-09). */
export async function POST(_req: Request, ctx: RouteContext<"/api/solve/[id]/solution">) {
  const { id } = await ctx.params;
  const userId = await currentUserId();
  if (!userId) return jsonError(404, "not_found", "Không tìm thấy phiên giải bài.");
  return handle(() => streamSolution(userId, id));
}
