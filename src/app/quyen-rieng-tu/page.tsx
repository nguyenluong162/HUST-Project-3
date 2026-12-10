import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Chính sách quyền riêng tư – Gia sư AI" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Chính sách quyền riêng tư">
      <p>
        Phần lớn người dùng là học sinh, nhiều bạn dưới 16 tuổi. Chúng tôi chỉ thu thập dữ liệu cần cho việc học và xử lý
        theo quy định bảo vệ dữ liệu cá nhân của Việt Nam (Nghị định 13/2023/NĐ-CP).
      </p>

      <h2>Chúng tôi lưu gì</h2>
      <ul>
        <li><strong>Tài khoản:</strong> email, mật khẩu (đã mã hoá một chiều), tên, thời điểm đồng ý điều khoản.</li>
        <li><strong>Hồ sơ học tập:</strong> lớp, năm sinh, mục tiêu, cách xưng hô, email bố mẹ và thời điểm bố mẹ đồng ý.</li>
        <li><strong>Nội dung học:</strong> đề bài (kể cả chữ đọc được từ ảnh bạn chụp), bài làm, tin nhắn hỏi đáp, đề trắc nghiệm và kết quả, đánh giá bạn gửi.</li>
        <li><strong>Nhật ký kỹ thuật:</strong> số lượt dùng, thời gian phản hồi, lỗi, để giữ dịch vụ ổn định và tính hạn mức.</li>
      </ul>
      <p>Chúng tôi không hỏi địa chỉ, số điện thoại, trường học hay ảnh chân dung.</p>

      <h2>Dùng để làm gì</h2>
      <ul>
        <li>Giải thích bài vừa sức theo lớp của bạn và nhớ lịch sử học để bạn xem lại.</li>
        <li>Gửi email xin phép bố mẹ (học sinh dưới 16 tuổi).</li>
        <li>Kiểm tra chất lượng: quản trị viên đọc các câu trả lời bị đánh giá “không hữu ích”, câu bị báo sai hoặc bị chặn để sửa lỗi.</li>
      </ul>
      <p>Không bán dữ liệu, không dùng cho quảng cáo.</p>

      <h2>Xử lý bằng AI</h2>
      <p>
        Đề bài, ảnh và tin nhắn được gửi tới mô hình AI chạy trên hạ tầng của nhà vận hành dịch vụ để tạo câu trả lời và kiểm
        duyệt nội dung. Hãy không đưa thông tin cá nhân (họ tên đầy đủ, địa chỉ, số điện thoại) vào đề bài hay tin nhắn.
      </p>

      <h2>Lưu bao lâu</h2>
      <ul>
        <li>Ảnh đề bài: chỉ dùng để đọc chữ, không lưu lại sau khi đọc xong.</li>
        <li>Lịch sử học: đến khi bạn yêu cầu xoá hoặc xoá tài khoản.</li>
        <li>Xoá tài khoản: toàn bộ dữ liệu được xoá trong vòng 30 ngày kể từ khi nhận yêu cầu.</li>
      </ul>

      <h2>Quyền của bạn và của bố mẹ</h2>
      <ul>
        <li>Xem và sửa hồ sơ ở trang Tài khoản.</li>
        <li>Yêu cầu bản sao dữ liệu, yêu cầu xoá tài khoản, hoặc rút lại đồng ý (với học sinh dưới 16 tuổi, bố mẹ có quyền này) bằng cách liên hệ theo mục cuối trang.</li>
      </ul>
    </LegalPage>
  );
}
