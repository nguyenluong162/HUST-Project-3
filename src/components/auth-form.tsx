"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email hoặc mật khẩu không đúng.",
  USER_ALREADY_EXISTS: "Email này đã có tài khoản. Bạn đăng nhập nhé.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email này đã có tài khoản. Bạn đăng nhập nhé.",
  PASSWORD_TOO_SHORT: "Mật khẩu cần ít nhất 8 ký tự.",
  PASSWORD_TOO_LONG: "Mật khẩu quá dài.",
  INVALID_EMAIL: "Email không hợp lệ.",
};

function message(error: { code?: string; message?: string; status?: number }) {
  if (error.code && ERRORS[error.code]) return ERRORS[error.code];
  if (error.status === 429) return "Bạn thử quá nhiều lần, đợi một lát rồi thử lại nhé.";
  return "Có lỗi xảy ra, bạn thử lại nhé.";
}

export function AuthForm({ mode, googleEnabled }: { mode: "sign-in" | "sign-up"; googleEnabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const signUp = mode === "sign-up";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = signUp
      ? await authClient.signUp.email({ email, password, name: "" })
      : await authClient.signIn.email({ email, password });
    if (error) {
      setError(message(error));
      setBusy(false);
      return;
    }
    router.push(signUp ? "/bat-dau" : "/");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Mật khẩu</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete={signUp ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
          />
          {signUp && <span className="text-xs text-muted">Ít nhất 8 ký tự.</span>}
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:text-black"
        >
          {busy ? "Đang xử lý…" : signUp ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      {googleEnabled && (
        <button
          type="button"
          onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/" })}
          className="rounded-full border border-line px-5 py-2 text-sm"
        >
          Tiếp tục với Google
        </button>
      )}

      <p className="text-sm text-muted">
        {signUp ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <Link href={signUp ? "/dang-nhap" : "/dang-ky"} className="text-accent underline-offset-4 hover:underline">
          {signUp ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>
    </div>
  );
}
