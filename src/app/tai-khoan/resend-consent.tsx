"use client";

import { useActionState } from "react";
import { resendConsentAction, type ActionState } from "@/app/actions/account";

export function ResendConsent() {
  const [state, action, pending] = useActionState<ActionState>(resendConsentAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="rounded-full border border-line px-4 py-1.5 text-sm disabled:opacity-50">
        {pending ? "Đang gửi…" : "Gửi lại email cho bố mẹ"}
      </button>
      {state.ok && <span className="text-sm text-muted">{state.ok}</span>}
      {state.error && <span role="alert" className="text-sm text-red-600">{state.error}</span>}
    </form>
  );
}
