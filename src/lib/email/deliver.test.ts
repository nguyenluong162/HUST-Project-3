import { describe, expect, it } from "vitest";
import { deliver, isPermanent, redact, type Mail, type Transport } from "./deliver";

const mail: Mail = { to: "bo@example.com", subject: "S", text: "T" };
const noSleep = async () => {};

/** Bộ gửi giả: lần lượt trả kết quả trong `steps` (Error thì ném, "hang" thì không bao giờ xong). */
function fake(steps: (string | Error | "hang")[]) {
  const calls: Mail[] = [];
  const t: Transport = {
    send: async (m) => {
      calls.push(m);
      const step = steps[calls.length - 1];
      if (step === "hang") return new Promise(() => {});
      if (step instanceof Error) throw step;
      return { messageId: step };
    },
  };
  return { t, calls };
}

const smtpError = (code: number) => Object.assign(new Error(`SMTP ${code}`), { responseCode: code });

describe("deliver", () => {
  it("gửi được ngay lần đầu", async () => {
    const { t, calls } = fake(["<id1>"]);
    expect(await deliver(t, mail, { sleep: noSleep })).toEqual({ ok: true, attempts: 1, messageId: "<id1>" });
    expect(calls).toEqual([mail]);
  });

  it("lỗi tạm thời (kết nối, 4xx) thì thử lại 1 lần", async () => {
    const { t, calls } = fake([new Error("ECONNREFUSED"), "<id2>"]);
    expect(await deliver(t, mail, { sleep: noSleep })).toEqual({ ok: true, attempts: 2, messageId: "<id2>" });
    expect(calls).toHaveLength(2);

    const again = fake([smtpError(421), smtpError(451)]);
    expect(await deliver(again.t, mail, { sleep: noSleep })).toEqual({ ok: false, attempts: 2, error: "SMTP 451" });
  });

  it("lỗi 5xx là vĩnh viễn: không thử lại", async () => {
    const { t, calls } = fake([smtpError(550), "<never>"]);
    expect(await deliver(t, mail, { sleep: noSleep })).toEqual({ ok: false, attempts: 1, error: "SMTP 550" });
    expect(calls).toHaveLength(1);
  });

  it("treo quá timeout thì tính là lỗi, rồi thử lại", async () => {
    const { t } = fake(["hang", "<id3>"]);
    expect(await deliver(t, mail, { timeoutMs: 20, sleep: noSleep })).toEqual({ ok: true, attempts: 2, messageId: "<id3>" });
    const stuck = fake(["hang", "hang"]);
    const r = await deliver(stuck.t, mail, { timeoutMs: 20, sleep: noSleep });
    expect(r).toMatchObject({ ok: false, attempts: 2 });
  });

  it("chờ giữa hai lần thử", async () => {
    const waits: number[] = [];
    const { t } = fake([new Error("x"), "<id>"]);
    await deliver(t, mail, { retryDelayMs: 1234, sleep: async (ms) => void waits.push(ms) });
    expect(waits).toEqual([1234]);
  });
});

describe("isPermanent", () => {
  it("chỉ 5xx", () => {
    expect(isPermanent(smtpError(550))).toBe(true);
    expect(isPermanent(smtpError(421))).toBe(false);
    expect(isPermanent(new Error("ETIMEDOUT"))).toBe(false);
    expect(isPermanent(null)).toBe(false);
  });
});

describe("redact", () => {
  it("thay mọi lần xuất hiện của chuỗi bí mật", () => {
    const link = "http://x/dong-y?token=abc";
    expect(redact(`Mở ${link}\nHoặc ${link}`, [link, ""])).toBe("Mở [đã ẩn]\nHoặc [đã ẩn]");
    expect(redact("không có gì", ["abc"])).toBe("không có gì");
  });
});
