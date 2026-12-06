"use client";

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

export function GradeSelect({ value, onChange }: { value: number; onChange: (g: number) => void }) {
  return (
    <label className="flex items-center gap-3">
      <span className="field-label">Lớp</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="field w-24 py-1.5 font-semibold">
        {GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </label>
  );
}
