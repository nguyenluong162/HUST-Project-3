"use client";

import { useState, useTransition } from "react";
import { confirmConsentAction } from "@/app/actions/account";

export function ConfirmButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok?: string; error?: string }>({});

  if (result.ok) {
    return <p className="border-2 border-ok bg-ok-wash px-4 py-3 font-semibold">Cảm ơn bạn. Con đã có thể dùng đầy đủ Gia sư Toán.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await confirmConsentAction(token)))}
        className="btn btn-primary w-full"
      >
        {pending ? "Đang xác nhận…" : "Tôi đồng ý cho con sử dụng"}
      </button>
      {result.error && <p role="alert" className="alert">{result.error}</p>}
    </div>
  );
}
