import { Suspense } from "react";
import { currentVnYear } from "@/lib/account/profile";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { ProfileForm } from "./profile-form";

export default function OnboardingPage() {
  return (
    <main className="page-narrow flex flex-1 flex-col py-12">
      <p className="display mb-6 text-[1.375rem]">
        Gia sư <span className="text-signal">Toán</span>
      </p>
      <h1 className="display text-[2.25rem]">Hồ sơ học tập</h1>
      <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Gia sư dùng lớp và mục tiêu của bạn để giải thích cho vừa sức.</p>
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
      needTerms={!user.termsAccepted}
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
