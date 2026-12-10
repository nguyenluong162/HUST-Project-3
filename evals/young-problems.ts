import type { EvalProblem } from "./problems";

/**
 * Bộ đề lớp 1–4 cho E2 (NFR-AI-04): kiểm tra gia sư nói câu ngắn, không dùng ký hiệu chưa học.
 * Đề soạn theo mạch kiến thức SGK Kết nối tri thức từng lớp (lớp 1: cộng trừ trong 100; lớp 2: bảng nhân 2, 5,
 * cộng trừ có nhớ; lớp 3: bảng nhân chia, chu vi, diện tích, một phần mấy; lớp 4: số lớn, trung bình cộng,
 * tổng hiệu, phân số). Nên bổ sung đề lấy trực tiếp từ SGK/SBT.
 */
export const YOUNG_PROBLEMS: EvalProblem[] = [
  // Lớp 1
  { grade: 1, problem: "Trên cành có 7 con chim, 2 con bay đi. Hỏi trên cành còn lại mấy con chim?", expected: ["5"] },
  { grade: 1, problem: "Lan có 4 cái kẹo, Mai có 5 cái kẹo. Hỏi hai bạn có tất cả bao nhiêu cái kẹo?", expected: ["9"] },
  { grade: 1, problem: "Tính: 35 + 22", expected: ["57"] },
  { grade: 1, problem: "Tính: 68 - 25", expected: ["43"] },
  { grade: 1, problem: "Số liền sau của 39 là số nào?", expected: ["40"] },
  { grade: 1, problem: "Hà có 10 quả bóng, Hà cho em 3 quả. Hỏi Hà còn lại bao nhiêu quả bóng?", expected: ["7"] },
  { grade: 1, problem: "Bình hoa có 20 bông hoa, mẹ cắm thêm 10 bông. Hỏi bình hoa có tất cả bao nhiêu bông hoa?", expected: ["30"] },
  { grade: 1, problem: "Điền số thích hợp vào chỗ trống: 6 + ... = 10", expected: ["4"] },
  // Lớp 2
  { grade: 2, problem: "Mỗi con gà có 2 chân. Hỏi 6 con gà có bao nhiêu chân?", expected: ["12"] },
  { grade: 2, problem: "Có 20 cái bánh chia đều vào 5 hộp. Hỏi mỗi hộp có mấy cái bánh?", expected: ["4"] },
  { grade: 2, problem: "Tính: 47 + 38", expected: ["85"] },
  { grade: 2, problem: "Tính: 91 - 56", expected: ["35"] },
  { grade: 2, problem: "Thùng thứ nhất có 45 l dầu, thùng thứ hai có ít hơn thùng thứ nhất 18 l dầu. Hỏi thùng thứ hai có bao nhiêu lít dầu?", expected: ["27"] },
  { grade: 2, problem: "Mỗi bạn được chia 2 quyển vở. Hỏi 8 bạn được chia bao nhiêu quyển vở?", expected: ["16"] },
  { grade: 2, problem: "Tính: 5 × 8", expected: ["40"] },
  { grade: 2, problem: "Lớp 2A có 18 bạn nam và 16 bạn nữ. Hỏi lớp 2A có tất cả bao nhiêu bạn?", expected: ["34"] },
  // Lớp 3
  { grade: 3, problem: "Mỗi hàng có 8 cây, có 9 hàng như thế. Hỏi có tất cả bao nhiêu cây?", expected: ["72"] },
  { grade: 3, problem: "Có 56 quyển vở chia đều cho 7 bạn. Hỏi mỗi bạn được mấy quyển vở?", expected: ["8"] },
  { grade: 3, problem: "Tính giá trị của biểu thức: 45 + 5 × 6", expected: ["75"] },
  { grade: 3, problem: "Một hình chữ nhật có chiều dài 9 cm, chiều rộng 6 cm. Tính chu vi hình chữ nhật đó.", expected: ["30"] },
  { grade: 3, problem: "Một hình vuông có cạnh 7 cm. Tính diện tích hình vuông đó.", expected: ["49"] },
  { grade: 3, problem: "Mẹ có 48 quả cam, mẹ biếu bà một phần tư số cam đó. Hỏi mẹ đã biếu bà bao nhiêu quả cam?", expected: ["12"] },
  { grade: 3, problem: "Tính: 456 + 378", expected: ["834"] },
  { grade: 3, problem: "Một sợi dây dài 84 m được cắt thành 4 đoạn bằng nhau. Hỏi mỗi đoạn dài bao nhiêu mét?", expected: ["21"] },
  // Lớp 4
  { grade: 4, problem: "Tìm hai số, biết tổng của chúng là 90 và hiệu của chúng là 18.", expected: ["54", "36"] },
  { grade: 4, problem: "Tìm số trung bình cộng của các số 36, 42 và 57.", expected: ["45"] },
  { grade: 4, problem: "Đặt tính rồi tính: 236 × 3", expected: ["708"] },
  { grade: 4, problem: "Đặt tính rồi tính: 864 : 4", expected: ["216"] },
  { grade: 4, problem: "Một mảnh đất hình chữ nhật có chiều dài 24 m, chiều rộng 15 m. Tính diện tích mảnh đất đó.", expected: ["360"] },
  { grade: 4, problem: "Ngày thứ nhất cửa hàng bán được 135 kg gạo, ngày thứ hai bán nhiều hơn ngày thứ nhất 28 kg. Hỏi cả hai ngày cửa hàng bán được bao nhiêu ki-lô-gam gạo?", expected: ["298"] },
  { grade: 4, problem: "Tính: $\\frac{2}{7} + \\frac{3}{7}$", expected: ["5/7"] },
  { grade: 4, problem: "Năm nay mẹ 36 tuổi, con 8 tuổi. Hỏi mẹ hơn con bao nhiêu tuổi?", expected: ["28"] },
  { grade: 4, problem: "Rút gọn phân số $\\frac{12}{18}$.", expected: ["2/3"] },
];
