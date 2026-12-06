"use client";

import { useState, useTransition } from "react";
import { confirmConsentAction } from "@/app/actions/account";

export function ConfirmButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok?: string; error?: string }>({});

  if (result.ok) {
    return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-medium">Cảm ơn bạn. Con đã có thể dùng đầy đủ Gia sư Toán.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await confirmConsentAction(token)))}
        className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:text-black"
      >
        {pending ? "Đang xác nhận…" : "Tôi đồng ý cho con sử dụng"}
      </button>
      {result.error && <p role="alert" className="text-sm text-red-600">{result.error}</p>}
    </div>
  );
}
