"use client";

import { useActionState } from "react";
import type { AdminActionState } from "../actions";
import { PREMIUM_DURATIONS } from "@/lib/admin/user-params";

type Action = (prev: AdminActionState, form: FormData) => Promise<AdminActionState>;

function Result({ state }: { state: AdminActionState }) {
  if (state.error) return <p role="alert" className="text-sm font-semibold text-bad">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-semibold text-ok">{state.ok}</p>;
  return null;
}

/** Khoá (bắt buộc ghi lý do) hoặc mở khoá. */
export function LockForm({ locked, action: lock }: { locked: boolean; action: Action }) {
  const [state, action, pending] = useActionState<AdminActionState, FormData>(lock, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="op" value={locked ? "unlock" : "lock"} />
      {!locked && (
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Lý do khoá</span>
          <input name="reason" required maxLength={200} placeholder="Vd. gửi nội dung không phù hợp nhiều lần" className="field" />
        </label>
      )}
      <div>
        <button type="submit" disabled={pending} className={`btn btn-sm ${locked ? "" : "border-bad text-bad"}`}>
          {pending ? "Đang xử lý…" : locked ? "Mở khoá tài khoản" : "Khoá tài khoản"}
        </button>
      </div>
      {!locked && <p className="text-xs text-ink-soft">Người dùng bị đăng xuất khỏi mọi thiết bị ngay và không đăng nhập lại được.</p>}
      <Result state={state} />
    </form>
  );
}

/** Gán Premium theo thời hạn, hoặc kết thúc Premium đang chạy. */
export function PlanForm({ premium, action: plan }: { premium: boolean; action: Action }) {
  const [state, action, pending] = useActionState<AdminActionState, FormData>(plan, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="field-label">{premium ? "Gia hạn Premium (tính lại từ hôm nay)" : "Gán Premium"}</span>
        <select name="duration" defaultValue="30" className="field">
          {PREMIUM_DURATIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="plan" value="premium" disabled={pending} className="btn btn-sm btn-ink">
          {premium ? "Gia hạn" : "Gán Premium"}
        </button>
        {premium && (
          <button type="submit" name="plan" value="free" disabled={pending} className="btn btn-sm">
            Kết thúc Premium
          </button>
        )}
      </div>
      <Result state={state} />
    </form>
  );
}

/** Đổi vai trò. */
export function RoleForm({ role, roles, action: setRole }: { role: string; roles: [string, string][]; action: Action }) {
  const [state, action, pending] = useActionState<AdminActionState, FormData>(setRole, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Vai trò</span>
        <select name="role" defaultValue={role} className="field">
          {roles.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div>
        <button type="submit" disabled={pending} className="btn btn-sm">
          {pending ? "Đang lưu…" : "Lưu vai trò"}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}
