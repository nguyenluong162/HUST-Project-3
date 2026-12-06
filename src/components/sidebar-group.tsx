"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { NavIcon } from "./nav-icons";

/** Nhóm đóng/mở trên thanh bên; nhớ trạng thái trong localStorage theo `storeKey`. */
export function SidebarGroup({ storeKey, title, children }: { storeKey: string; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const panelId = useId();

  useEffect(() => {
    // Đọc trạng thái đã lưu sau khi hydrate để server và client khớp nhau.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(`sidebar:${storeKey}`) === "0") setOpen(false);
  }, [storeKey]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem(`sidebar:${storeKey}`, next ? "1" : "0");
  };

  return (
    <section className="border-b-2 border-rule">
      <h2>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex h-12 w-full items-center gap-2 px-3 text-left text-sm font-semibold hover:bg-wash"
        >
          <span className="flex-1">{title}</span>
          <NavIcon name="chevron" className={`size-4 transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div id={panelId} hidden={!open} className="pb-3">
        {children}
      </div>
    </section>
  );
}
