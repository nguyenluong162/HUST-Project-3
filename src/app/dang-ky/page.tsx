import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { isGoogleEnabled } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <h1 className="text-xl font-semibold">Tạo tài khoản</h1>
      <p className="mb-6 text-sm text-muted">Gia sư Toán · Miễn phí 5 lượt giải bài mỗi ngày.</p>
      <Suspense>
        <RedirectIfSignedIn />
      </Suspense>
      <AuthForm mode="sign-up" googleEnabled={isGoogleEnabled()} />
    </main>
  );
}

async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/");
  return null;
}
