import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Điều khoản sử dụng – Gia sư AI" };

export default function TermsPage() {
  return (
    <LegalPage title="Điều khoản sử dụng">
      <h2>Dịch vụ là gì</h2>
      <p>
        Gia sư Toán AI hướng dẫn học sinh lớp 1–12 giải bài Toán từng bước theo sách giáo khoa Kết nối tri thức: gợi ý
        trước, lời giải sau; hỏi đáp Toán; làm đề trắc nghiệm. Câu trả lời do mô hình trí tuệ nhân tạo (AI) tạo ra.
      </p>

      <h2>AI có thể sai</h2>
      <ul>
        <li>Gia sư có thể hiểu nhầm đề, tính sai hoặc giải thích chưa đúng. Hãy kiểm tra lại kết quả, nhất là trước bài kiểm tra.</li>
        <li>Dịch vụ hỗ trợ việc học, không thay thế thầy cô và không bảo đảm điểm số.</li>
        <li>Thấy câu trả lời sai, bạn bấm “Không hữu ích” hoặc “Báo câu sai” để chúng tôi xem lại.</li>
      </ul>

      <h2>Tài khoản</h2>
      <ul>
        <li>Mỗi người dùng một tài khoản, tự giữ bí mật mật khẩu.</li>
        <li>Học sinh dưới 16 tuổi cần bố hoặc mẹ đồng ý qua email. Trong lúc chờ, một số tính năng (như gửi ảnh) bị hạn chế.</li>
        <li>Gói Miễn phí có hạn mức lượt dùng mỗi ngày; gói Premium có hạn mức cao hơn.</li>
      </ul>

      <h2>Sử dụng đúng mục đích</h2>
      <p>Bạn đồng ý không:</p>
      <ul>
        <li>gửi nội dung bạo lực, tình dục, xúc phạm người khác, hoặc thông tin cá nhân của người khác;</li>
        <li>tìm cách vượt hạn mức, gọi dịch vụ tự động hàng loạt, hoặc khiến AI làm việc ngoài mục đích học Toán;</li>
        <li>dùng dịch vụ để gian lận trong giờ kiểm tra, thi cử.</li>
      </ul>
      <p>
        Nội dung không phù hợp sẽ bị chặn tự động. Tài khoản vi phạm nhiều lần có thể bị khoá; khoá nhầm, bạn liên hệ
        theo mục cuối trang.
      </p>

      <h2>Thay đổi điều khoản</h2>
      <p>Khi điều khoản thay đổi, lần đăng nhập sau bạn sẽ được hỏi đồng ý bản mới trước khi tiếp tục sử dụng.</p>
    </LegalPage>
  );
}
