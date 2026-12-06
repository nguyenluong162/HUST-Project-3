"use client";

import { useActionState, useState } from "react";
import { saveProfileAction, type ActionState } from "@/app/actions/account";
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

const field = "rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent";

export function ProfileForm({ initial, currentYear }: { initial: ProfileFormValues; currentYear: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProfileAction, {});
  // Ô nhập có kiểm soát: React 19 đặt lại ô không kiểm soát sau mỗi lần action chạy,
  // nên khi server báo lỗi học sinh sẽ mất dữ liệu vừa nhập.
  const [name, setName] = useState(initial.name);
  const [grade, setGrade] = useState(String(initial.grade));
  const [birthYear, setBirthYear] = useState(initial.birthYear ? String(initial.birthYear) : "");
  const [goal, setGoal] = useState(initial.goal);
  const [addressForm, setAddressForm] = useState(initial.addressForm);
  const [parentEmail, setParentEmail] = useState(initial.parentEmail);
  const minor = /^\d{4}$/.test(birthYear) && needsParentConsent(Number(birthYear), currentYear);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Tên của bạn</span>
        <input name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Lớp</span>
          <select name="grade" value={grade} onChange={(e) => setGrade(e.target.value)} className={field}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Năm sinh</span>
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

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Mục tiêu</span>
        <select name="goal" value={goal} onChange={(e) => setGoal(e.target.value)} className={field}>
          {GOALS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="mb-1 font-medium">Gia sư xưng hô với bạn</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="addressForm" value="minh-ban" checked={addressForm === "minh-ban"} onChange={() => setAddressForm("minh-ban")} />
          “mình – bạn”
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="addressForm" value="thay-em" checked={addressForm === "thay-em"} onChange={() => setAddressForm("thay-em")} />
          “thầy/cô – em”
        </label>
      </fieldset>

      {minor ? (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Email của bố hoặc mẹ</span>
          <input name="parentEmail" type="email" required value={parentEmail} onChange={(e) => setParentEmail(e.target.value)} className={field} />
          <span className="text-xs text-muted">
            Bạn dưới 16 tuổi nên cần bố mẹ đồng ý. Mình sẽ gửi email xin phép; trong lúc chờ bạn vẫn học được.
          </span>
        </label>
      ) : (
        <input type="hidden" name="parentEmail" value="" />
      )}

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white disabled:opacity-50 dark:text-black"
      >
        {pending ? "Đang lưu…" : "Lưu và bắt đầu học"}
      </button>
    </form>
  );
}
