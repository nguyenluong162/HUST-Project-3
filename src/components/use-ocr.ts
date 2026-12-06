"use client";

import { useState } from "react";

/** Gửi ảnh lên /api/ocr, trả về Markdown của đề (FR-SOLVE-02). */
export function useOcr() {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  async function read(file: File): Promise<string | null> {
    setReading(true);
    setError("");
    const form = new FormData();
    form.append("image", file);
    try {
      const res = await fetch("/api/ocr", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Không đọc được ảnh.");
      return data.markdown as string;
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setReading(false);
    }
  }

  return { read, reading, error };
}
