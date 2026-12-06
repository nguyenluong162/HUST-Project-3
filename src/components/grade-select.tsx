"use client";

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

export function GradeSelect({ value, onChange }: { value: number; onChange: (g: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">Lớp</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-md border border-line bg-background px-2 py-1"
      >
        {GRADES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </label>
  );
}
