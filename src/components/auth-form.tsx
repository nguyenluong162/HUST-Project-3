"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TermsCheckbox } from "@/components/terms-checkbox";
import { authClient } from "@/lib/auth-client";

const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email hoặc mật khẩu không đúng.",
  USER_ALREADY_EXISTS: "Email này đã có tài khoản. Bạn đăng nhập nhé.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email này đã có tài khoản. Bạn đăng nhập nhé.",
  PASSWORD_TOO_SHORT: "Mật khẩu cần ít nhất 8 ký tự.",
  PASSWORD_TOO_LONG: "Mật khẩu quá dài.",
  INVALID_EMAIL: "Email không hợp lệ.",
  TERMS_REQUIRED: "Bạn cần đồng ý điều khoản để tạo tài khoản.",
  ACCOUNT_LOCKED: "Tài khoản này đã bị khoá. Liên hệ quản trị viên nếu bạn nghĩ đây là nhầm lẫn.",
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
  const [acceptTerms, setAcceptTerms] = useState(false);
  const signUp = mode === "sign-up";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = signUp
      ? await authClient.signUp.email({ email, password, name: "", acceptTerms } as Parameters<typeof authClient.signUp.email>[0])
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
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Mật khẩu</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete={signUp ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
          />
          {signUp && <span className="text-xs text-ink-soft">Ít nhất 8 ký tự.</span>}
        </label>
        {signUp && <TermsCheckbox checked={acceptTerms} onChange={setAcceptTerms} />}
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary mt-2 w-full"
        >
          {busy ? "Đang xử lý…" : signUp ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
      </form>

      {googleEnabled && (
        <button
          type="button"
          onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/" })}
          className="btn w-full"
        >
          Tiếp tục với Google
        </button>
      )}

      <p className="text-sm">
        {signUp ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <Link href={signUp ? "/dang-nhap" : "/dang-ky"} className="link">
          {signUp ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>
    </div>
  );
}
