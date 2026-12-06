import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { getAttemptResult, getQuizForTaking } from "@/lib/quiz/service";
import { requirePageUser } from "@/lib/session";
import { QuizRunner } from "./quiz-runner";

export default function QuizTakePage({ params, searchParams }: PageProps<"/trac-nghiem/[id]">) {
  return (
    <AppShell active="quiz">
      <main className="page flex flex-1 flex-col py-6">
        <Suspense fallback={<p className="text-sm text-muted">Đang mở đề…</p>}>
          <Loader params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function Loader({
  params,
  searchParams,
}: {
  params: PageProps<"/trac-nghiem/[id]">["params"];
  searchParams: PageProps<"/trac-nghiem/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePageUser();
  const quiz = await getQuizForTaking(user.id, id);
  if (!quiz) notFound();
  const attemptId = typeof sp["ket-qua"] === "string" ? sp["ket-qua"] : null;
  const result = attemptId ? await getAttemptResult(user.id, attemptId) : null;
  return (
    <>
      <QuizRunner quiz={quiz} initialResult={result} />
    </>
  );
}
