import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentUserId } from "@/lib/guest";
import { getSessionView } from "@/lib/solve/service";
import { SolveWorkspace } from "./solve-workspace";

export default function SolvePage({ params }: PageProps<"/giai/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang mở bài…</p>}>
        <SolveLoader params={params} />
      </Suspense>
    </main>
  );
}

async function SolveLoader({ params }: { params: PageProps<"/giai/[id]">["params"] }) {
  const { id } = await params;
  const view = await getSessionView(await currentUserId(), id);
  if (!view) notFound();
  return <SolveWorkspace initial={view} />;
}
