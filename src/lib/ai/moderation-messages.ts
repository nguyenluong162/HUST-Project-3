/** Câu trả lời cố định khi kiểm duyệt chặn (NFR-AI-03). Không có "server-only": giao diện cũng dùng để nhận biết. */

export const BLOCKED_MESSAGE =
  "Nội dung này không phù hợp nên gia sư không trả lời được. Bạn hỏi mình một câu về Toán nhé.";

/** Trả lời khi học sinh nói đến tự hại: động viên, hướng tới người lớn và đường dây hỗ trợ. */
export const SELF_HARM_SUPPORT = [
  "Mình rất tiếc khi biết bạn đang thấy như vậy. Bạn không phải một mình đâu, và cảm giác này có thể được giúp đỡ.",
  "",
  "- Hãy nói ngay với bố mẹ, thầy cô hoặc một người lớn mà bạn tin tưởng.",
  "- Gọi **Tổng đài quốc gia bảo vệ trẻ em 111** (miễn phí, 24/7) để được lắng nghe và hỗ trợ.",
  "- Nếu bạn đang gặp nguy hiểm ngay lúc này, hãy gọi **115** hoặc nhờ người ở gần giúp đỡ ngay.",
  "",
  "Khi nào bạn thấy ổn hơn, mình vẫn ở đây để cùng bạn học Toán.",
].join("\n");

/** Thay cho câu trả lời của model khi đầu ra bị chặn. */
export const OUTPUT_REPLACEMENT = "Gia sư chưa đưa ra được câu trả lời phù hợp cho nội dung này. Bạn thử hỏi lại theo cách khác nhé.";
