"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavIcon, type IconName } from "./nav-icons";

export type NavKey = "solve" | "quiz" | "ask" | "progress" | "account" | "admin";

const NAV: { key: NavKey; href: string; label: string; short: string; icon: IconName }[] = [
  { key: "solve", href: "/", label: "Giải bài", short: "Giải bài", icon: "solve" },
  { key: "quiz", href: "/trac-nghiem", label: "Trắc nghiệm", short: "Trắc n.", icon: "quiz" },
  { key: "ask", href: "/hoi-dap", label: "Hỏi đáp", short: "Hỏi đáp", icon: "ask" },
  { key: "progress", href: "/tien-do", label: "Tiến độ", short: "Tiến độ", icon: "progress" },
];

const SOON: { label: string; icon: IconName }[] = [
  { label: "Flashcard", icon: "cards" },
];

function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`display whitespace-nowrap text-[1.375rem] ${className}`}>
      Gia sư <span className="text-signal">Toán</span>
    </Link>
  );
}

/**
 * Khung ứng dụng: thanh bên đầy đủ (từ 1024px), thanh hẹp 72px (640–1023px),
 * thanh trên + tab dưới đáy (dưới 640px). Dưới 1024px thanh bên đầy đủ là ngăn kéo mở bằng nút ☰.
 * `sidebar` là phần dữ liệu (bài gần đây, lượt, tài khoản) do server dựng.
 */
export function ShellFrame({
  active,
  sidebar,
  quotaTag,
  quotaShort,
  children,
}: {
  active: NavKey;
  sidebar: ReactNode;
  quotaTag: ReactNode;
  quotaShort: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const keyboard = useKeyboardOpen();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      openerRef.current?.focus();
    };
  }, [open]);

  const openDrawer = (e: React.MouseEvent<HTMLElement>) => {
    openerRef.current = e.currentTarget;
    setOpen(true);
  };

  const menuButton = (cls: string) => (
    <button
      type="button"
      onClick={openDrawer}
      aria-expanded={open}
      aria-controls="sidebar"
      aria-label="Mở thanh bên"
      className={`grid place-items-center border-2 border-ink bg-paper hover:bg-wash ${cls}`}
    >
      <NavIcon name="menu" />
    </button>
  );

  return (
    <div className={`flex flex-1 ${keyboard ? "" : "max-sm:[--dock:4rem]"}`}>
      {/* Thanh hẹp: máy tính bảng */}
      <nav
        aria-label="Chính"
        className="sticky top-0 hidden h-dvh w-[72px] flex-none flex-col border-r-2 border-ink bg-paper sm:flex lg:hidden"
      >
        <div className="flex h-12 flex-none items-center justify-center border-b-2 border-ink">{menuButton("size-9")}</div>
        <RailLink href="/" label="Bài mới" icon="plus" on={false} />
        {NAV.map((n) => (
          <RailLink key={n.key} href={n.href} label={n.short} icon={n.icon} on={active === n.key} />
        ))}
        <span className="flex-1" />
        <div className="flex h-12 flex-none items-center justify-center border-t-2 border-ink text-xs font-bold">{quotaShort}</div>
      </nav>

      {/* Lớp phủ khi ngăn kéo mở */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-[#0b1f3a]/45 transition-opacity duration-200 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Thanh bên đầy đủ / ngăn kéo */}
      <aside
        id="sidebar"
        aria-label="Thanh bên"
        onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}
        className={`fixed inset-y-0 left-0 z-50 flex w-[296px] max-w-[85vw] flex-col border-r-2 border-ink bg-paper transition-[translate,visibility] duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-0 lg:bottom-auto lg:z-auto lg:visible lg:h-dvh lg:w-[264px] lg:max-w-none lg:flex-none lg:translate-x-0 ${
          open ? "translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-12 flex-none items-center gap-3 border-b-2 border-ink px-3">
          <Logo />
          <span className="flex-1" />
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng thanh bên"
            className="grid size-9 place-items-center border-2 border-ink hover:bg-wash lg:hidden"
          >
            <NavIcon name="close" />
          </button>
        </div>
        <Link href="/" className="btn btn-ink m-3 flex-none justify-start gap-2.5 px-3">
          <NavIcon name="plus" />
          Bài mới
        </Link>
        <nav aria-label="Chính" className="flex-none">
          <ul className="border-b-2 border-rule">
            {NAV.map((n) => {
              const on = active === n.key;
              return (
                <li key={n.key} className="border-t-2 border-rule">
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex h-12 items-center gap-3 px-3 text-sm font-semibold ${on ? "bg-ink text-paper" : "hover:bg-wash"}`}
                  >
                    {on && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-signal" />}
                    <NavIcon name={n.icon} />
                    {n.label}
                  </Link>
                </li>
              );
            })}
            {SOON.map((s) => (
              <li key={s.label} className="border-t-2 border-rule">
                <span aria-disabled="true" className="flex h-12 items-center gap-3 px-3 text-sm font-semibold text-ink-soft">
                  <NavIcon name={s.icon} />
                  {s.label}
                  <span className="tag ml-auto border-rule px-1.5 py-0 text-[0.6875rem] font-bold text-ink-soft">sắp có</span>
                </span>
              </li>
            ))}
          </ul>
        </nav>
        {sidebar}
      </aside>

      {/* Nội dung */}
      <div className={`app-main flex min-w-0 flex-1 flex-col ${keyboard ? "" : "max-sm:pb-16"}`}>
        <header className="sticky top-0 z-30 flex h-12 flex-none items-center gap-3 border-b-2 border-ink bg-paper px-3 sm:hidden">
          {menuButton("size-9")}
          <Logo className="text-[1.25rem]" />
          <span className="flex-1" />
          {quotaTag}
        </header>
        {children}
      </div>

      {/* Tab dưới đáy: điện thoại */}
      <nav
        aria-label="Chuyển nhanh"
        hidden={keyboard}
        className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-4 border-t-2 border-ink bg-paper sm:hidden"
      >
        {NAV.map((n) => {
          const on = active === n.key;
          return (
            <Link
              key={n.key}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-xs font-semibold [&:not(:first-child)]:border-l-2 [&:not(:first-child)]:border-ink ${
                on ? "bg-ink text-paper" : "hover:bg-wash"
              }`}
            >
              {on && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-signal" />}
              <NavIcon name={n.icon} />
              {n.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Bàn phím ảo đang mở (vùng nhìn thấy thấp hơn cửa sổ đáng kể): ẩn tab đáy để khung soạn nằm sát bàn phím. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const check = () => setOpen(vv.scale < 1.05 && window.innerHeight - vv.height > 150);
    vv.addEventListener("resize", check);
    return () => vv.removeEventListener("resize", check);
  }, []);
  return open;
}

function RailLink({ href, label, icon, on }: { href: string; label: string; icon: IconName; on: boolean }) {
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`relative flex h-15 flex-none flex-col items-center justify-center gap-1 border-b-2 border-rule text-[0.6875rem] font-semibold ${
        on ? "border-ink bg-ink text-paper" : "hover:bg-wash"
      }`}
    >
      {on && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-signal" />}
      <NavIcon name={icon} />
      {label}
    </Link>
  );
}
