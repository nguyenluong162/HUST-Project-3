"use client";

import { useActionState, useState } from "react";
import { saveProfileAction, type ActionState } from "@/app/actions/account";
import { TermsCheckbox } from "@/components/terms-checkbox";
import { needsParentConsent } from "@/lib/account/consent-rules";

const GOALS: [string, string][] = [
  ["theo-kip-lop", "Theo kịp bài trên lớp"],
  ["on-kiem-tra", "Ôn kiểm tra"],
  ["thi-vao-6", "Thi vào lớp 6"],
  ["thi-vao-10", "Thi vào lớp 10"],
  ["thi-tot-nghiep", "Thi tốt nghiệp THPT"],
];

export interface ProfileFormValues {
  name: string;
  grade: number;
  birthYear: number | null;
  goal: string;
  addressForm: "minh-ban" | "thay-em";
  parentEmail: string;
}

const field = "field";

export function ProfileForm({
  initial,
  currentYear,
  needTerms,
}: {
  initial: ProfileFormValues;
  currentYear: number;
  /** Chưa đồng ý bản điều khoản hiện hành (đăng nhập Google, hoặc điều khoản vừa đổi) */
  needTerms: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProfileAction, {});
  // Ô nhập có kiểm soát: React 19 đặt lại ô không kiểm soát sau mỗi lần action chạy,
  // nên khi server báo lỗi học sinh sẽ mất dữ liệu vừa nhập.
  const [name, setName] = useState(initial.name);
  const [grade, setGrade] = useState(String(initial.grade));
  const [birthYear, setBirthYear] = useState(initial.birthYear ? String(initial.birthYear) : "");
  const [goal, setGoal] = useState(initial.goal);
  const [addressForm, setAddressForm] = useState(initial.addressForm);
  const [parentEmail, setParentEmail] = useState(initial.parentEmail);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const minor = /^\d{4}$/.test(birthYear) && needsParentConsent(Number(birthYear), currentYear);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="field-label">Tên của bạn</span>
        <input name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Lớp</span>
          <select name="grade" value={grade} onChange={(e) => setGrade(e.target.value)} className={field}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Năm sinh</span>
          <input
            name="birthYear"
            inputMode="numeric"
            required
            pattern="\d{4}"
            placeholder={String(currentYear - 12)}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className={field}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="field-label">Mục tiêu</span>
        <select name="goal" value={goal} onChange={(e) => setGoal(e.target.value)} className={field}>
          {GOALS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="field-label mb-1.5">Gia sư xưng hô với bạn</legend>
        <div className="grid grid-cols-2 border-2 border-ink bg-paper">
          {(
            [
              ["minh-ban", "“mình – bạn”"],
              ["thay-em", "“thầy/cô – em”"],
            ] as const
          ).map(([v, label], i) => (
            <label
              key={v}
              className={`flex h-12 cursor-pointer items-center justify-center text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-signal ${
                i > 0 ? "border-l-2 border-ink" : ""
              } ${addressForm === v ? "bg-ink text-paper" : "hover:bg-wash"}`}
            >
              <input type="radio" name="addressForm" value={v} checked={addressForm === v} onChange={() => setAddressForm(v)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {minor ? (
        <label className="flex flex-col gap-1.5">
          <span className="field-label">Email của bố hoặc mẹ</span>
          <input name="parentEmail" type="email" required value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={field} />
          <span className="text-xs text-ink-soft">
            Bạn dưới 16 tuổi nên cần bố mẹ đồng ý. Mình sẽ gửi email xin phép; trong lúc chờ bạn vẫn học được.
          </span>
        </label>
      ) : (
        <input type="hidden" name="parentEmail" value="" />
      )}

      {needTerms && <TermsCheckbox checked={acceptTerms} onChange={setAcceptTerms} />}

      {state.error && (
        <p role="alert" className="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="btn btn-primary mt-2 w-full"
      >
        {pending ? "Đang lưu…" : "Lưu và bắt đầu học"}
      </button>
    </form>
  );
}
