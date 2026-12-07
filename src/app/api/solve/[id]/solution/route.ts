import { handle } from "@/lib/http";
import { limitAiCalls } from "@/lib/rate-limit";
import { requireApiUser } from "@/lib/session";
import { streamSolution } from "@/lib/solve/service";

export const maxDuration = 60;

/** Lời giải đầy đủ, stream dạng text (FR-SOLVE-09). Trừ 1 lượt xem lời giải khi sinh mới. */
export async function POST(_req: Request, ctx: RouteContext<"/api/solve/[id]/solution">) {
  const { id } = await ctx.params;
  return handle(async () => {
    const user = await requireApiUser();
    await limitAiCalls(user.id);
    return streamSolution(user.id, id);
  });
}
