"use client";

import { useActionState } from "react";
import { resendConsentAction, type ActionState } from "@/app/actions/account";

export function ResendConsent() {
  const [state, action, pending] = useActionState<ActionState>(resendConsentAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="btn btn-sm">
        {pending ? "Đang gửi…" : "Gửi lại email cho bố mẹ"}
      </button>
      {state.ok && <span role="status" className="text-sm font-semibold text-ok">{state.ok}</span>}
      {state.error && <span role="alert" className="text-sm font-semibold text-bad">{state.error}</span>}
    </form>
  );
}
