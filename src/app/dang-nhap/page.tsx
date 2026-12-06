import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { isGoogleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export default function Page() {
  return (
    <main className="page-narrow flex flex-1 flex-col justify-center py-12">
      <p className="display mb-6 text-[1.375rem]">
        Gia sư <span className="text-signal">Toán</span>
      </p>
      <div className="panel p-5 sm:p-6">
        <h1 className="display text-[2.25rem]">Đăng nhập</h1>
        <p className="mb-6 mt-2 text-[0.9375rem] text-ink-soft">Chào mừng bạn quay lại.</p>
        <Suspense>
          <RedirectIfSignedIn />
        </Suspense>
        <AuthForm mode="sign-in" googleEnabled={isGoogleEnabled()} />
      </div>
    </main>
  );
}

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/");
  return null;
}
