"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/dang-nhap") } })}
      className="btn btn-sm"
    >
      Đăng xuất
    </button>
  );
}
