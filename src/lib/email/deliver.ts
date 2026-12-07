/** Phần gửi email không phụ thuộc CSDL hay nhà cung cấp, để test được bằng bộ gửi giả. */

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface Transport {
  /** Trả mã thư của nhà cung cấp (Message-ID) nếu có. */
  send(mail: Mail): Promise<{ messageId?: string }>;
}

export type DeliveryResult =
  | { ok: true; attempts: number; messageId?: string }
  | { ok: false; attempts: number; error: string };

export interface DeliverOptions {
  /** Thời gian tối đa cho một lần gửi. */
  timeoutMs?: number;
  /** Số lần thử tổng cộng (lần đầu + thử lại). */
  maxAttempts?: number;
  /** Chờ trước khi thử lại. */
  retryDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Lỗi SMTP 5xx là lỗi vĩnh viễn (địa chỉ sai, bị từ chối): thử lại cũng vô ích.
 * Lỗi kết nối, hết giờ, 4xx là tạm thời.
 */
export function isPermanent(e: unknown): boolean {
  const code = (e as { responseCode?: unknown } | null)?.responseCode;
  return typeof code === "number" && code >= 500 && code < 600;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Gửi quá ${ms} ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

/** Gửi một email, thử lại khi lỗi tạm thời. Không ném lỗi: kết quả nằm trong giá trị trả về. */
export async function deliver(transport: Transport, mail: Mail, opts: DeliverOptions = {}): Promise<DeliveryResult> {
  const { timeoutMs = 8_000, maxAttempts = 2, retryDelayMs = 1_000, sleep = defaultSleep } = opts;
  let error = "";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const { messageId } = await withTimeout(transport.send(mail), timeoutMs);
      return { ok: true, attempts: attempt, messageId };
    } catch (e) {
      error = (e as Error)?.message || String(e);
      if (isPermanent(e) || attempt === maxAttempts) return { ok: false, attempts: attempt, error };
      await sleep(retryDelayMs);
    }
  }
  return { ok: false, attempts: maxAttempts, error };
}

/** Bản lưu vào nhật ký: thay các chuỗi bí mật (link có token) bằng "[đã ẩn]". */
export function redact(text: string, secrets: readonly string[]): string {
  return secrets.filter(Boolean).reduce((t, s) => t.split(s).join("[đã ẩn]"), text);
}
