import { Markdown } from "@/components/markdown";
import { SELF_HARM_SUPPORT } from "@/lib/ai/moderation-messages";

/**
 * Thông báo lỗi của một thao tác. Riêng lời hỗ trợ khi học sinh nói đến tự hại (NFR-AI-03) không phải lỗi:
 * hiện trong khung thường, có định dạng (đậm số đường dây), không tô đỏ.
 */
export function ErrorNotice({ message, className = "" }: { message: string; className?: string }) {
  if (message === SELF_HARM_SUPPORT) {
    return (
      <div role="status" className={`panel px-3 py-3 ${className}`}>
        <Markdown>{message}</Markdown>
      </div>
    );
  }
  return (
    <p role="alert" className={`alert ${className}`}>
      {message}
    </p>
  );
}
