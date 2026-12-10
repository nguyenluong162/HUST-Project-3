/** Quy tắc giám sát (F4), thuần để test được. */

/** Ngưỡng cảnh báo lỗi AI: trong cửa sổ 15 phút, đủ số lời gọi và tỉ lệ lỗi vượt ngưỡng. */
export const AI_ALERT = { windowMin: 15, minCalls: 20, errorRate: 0.2, cooldownMin: 30 } as const;

export function aiErrorAlert(calls: number, errors: number) {
  return calls >= AI_ALERT.minCalls && errors / calls >= AI_ALERT.errorRate;
}

/** Bỏ query string và mã định danh dài khỏi đường dẫn để không lưu dữ liệu cá nhân, và để gom nhóm. */
export function scrubPath(path: string) {
  return path.split("?")[0].split("#")[0].slice(0, 300);
}

/** Dấu vân tay gom nhóm lỗi: bỏ số, id, chuỗi hex dài trong thông điệp để các lỗi cùng loại gộp lại. */
export function fingerprintSource(name: string, message: string, routePath: string) {
  const norm = message
    .replace(/\b[0-9a-f]{8,}\b/gi, "#")
    .replace(/\bc[a-z0-9]{20,}\b/g, "#") // cuid
    .replace(/\d+/g, "0")
    .slice(0, 300);
  return `${name}|${norm}|${routePath}`;
}

/** Chống gửi cảnh báo dồn dập: cùng một khoá chỉ gửi lại sau `cooldownMs`. */
export class Throttle {
  private last = new Map<string, number>();
  constructor(private cooldownMs: number) {}
  allow(key: string, now = Date.now()) {
    const t = this.last.get(key);
    if (t !== undefined && now - t < this.cooldownMs) return false;
    this.last.set(key, now);
    if (this.last.size > 500) this.last.delete(this.last.keys().next().value!);
    return true;
  }
}
