import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getAttemptResult, getQuizForTaking } from "@/lib/quiz/service";
import { requirePageUser } from "@/lib/session";
import { QuizRunner } from "./quiz-runner";

export default function QuizTakePage({ params, searchParams }: PageProps<"/trac-nghiem/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6">
      <Suspense fallback={<p className="text-sm text-muted">Đang mở đề…</p>}>
        <Loader params={params} searchParams={searchParams} />
      </Suspense>
    </main>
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
      <AppHeader user={user} active="quiz" />
      <QuizRunner quiz={quiz} initialResult={result} />
    </>
  );
}
