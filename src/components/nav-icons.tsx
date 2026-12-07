/** Biểu tượng nét vuông (miter, square cap) cho điều hướng; 20px, theo màu chữ. */
const PATHS = {
  solve: "M3 21l4-1L19 8l-3-3L4 17zM14 7l3 3",
  quiz: "M3 3h18v18H3zM7 8h2M7 12h2M7 16h2M12 8h5M12 12h5M12 16h5",
  ask: "M3 4h18v13H9l-5 4v-4H3z",
  cards: "M5 3h14v18H5zM2 7v14h13",
  progress: "M3 21h18M6 17v-5M11 17V8M16 17v-7M21 17V4",
  plus: "M12 4v16M4 12h16",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M5 5l14 14M19 5L5 19",
  chevron: "M6 9l6 6 6-6",
  admin: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
} as const;

export type IconName = keyof typeof PATHS;

export function NavIcon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`flex-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
