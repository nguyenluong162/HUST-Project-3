"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/dang-nhap") } })}
      className="text-muted underline-offset-4 hover:underline"
    >
      Đăng xuất
    </button>
  );
}
