"use client";

import Link from "next/link";

export function TermsCheckbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        name="acceptTerms"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-[var(--color-ink)]"
      />
      <span>
        Tôi đã đọc và đồng ý{" "}
        <Link href="/dieu-khoan" target="_blank" className="link">
          Điều khoản sử dụng
        </Link>{" "}
        và{" "}
        <Link href="/quyen-rieng-tu" target="_blank" className="link">
          Chính sách quyền riêng tư
        </Link>
        . Nếu dưới 16 tuổi, mình sẽ nhờ bố mẹ đọc cùng.
      </span>
    </label>
  );
}
