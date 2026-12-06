import { Suspense } from "react";
import { currentVnYear } from "@/lib/account/profile";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { ProfileForm } from "./profile-form";

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-10">
      <h1 className="text-xl font-semibold">Hồ sơ học tập</h1>
      <p className="mb-6 text-sm text-muted">Gia sư dùng lớp và mục tiêu của bạn để giải thích cho vừa sức.</p>
      <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  const user = await requirePageUser({ allowNoProfile: true });
  const profile = await db().profile.findUnique({ where: { userId: user.id } });
  return (
    <ProfileForm
      currentYear={currentVnYear()}
      initial={{
        name: user.name,
        grade: profile?.grade ?? 6,
        birthYear: profile?.birthYear ?? null,
        goal: profile?.goal ?? "theo-kip-lop",
        addressForm: profile?.addressForm === "thay-em" ? "thay-em" : "minh-ban",
        parentEmail: profile?.parentEmail ?? "",
      }}
    />
  );
}
