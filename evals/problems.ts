/**
 * Bộ đề mẫu cho eval (NFR-AI-01, NFR-AI-05). Trọng tâm lớp 5–8.
 * `expected`: các giá trị phải có trong đáp án cuối của kế hoạch giải.
 * Mở rộng lên ≥ 300 đề lấy từ SGK / SBT Kết nối tri thức trước go-live.
 */
export interface EvalProblem {
  grade: number;
  problem: string;
  expected: string[];
}

export const PROBLEMS: EvalProblem[] = [
  { grade: 1, problem: "Lan có 5 quả táo, mẹ cho thêm 3 quả. Hỏi Lan có tất cả bao nhiêu quả táo?", expected: ["8"] },
  { grade: 2, problem: "Một lớp có 32 học sinh, trong đó có 15 học sinh nữ. Hỏi lớp đó có bao nhiêu học sinh nam?", expected: ["17"] },
  { grade: 3, problem: "Mỗi hộp có 6 cái bánh. Hỏi 7 hộp như thế có bao nhiêu cái bánh?", expected: ["42"] },
  { grade: 4, problem: "Tìm hai số, biết tổng của chúng là 120 và hiệu của chúng là 24.", expected: ["72", "48"] },
  { grade: 5, problem: "Một mảnh vườn hình chữ nhật có chiều dài 25 m, chiều rộng bằng $\\frac{3}{5}$ chiều dài. Tính diện tích mảnh vườn.", expected: ["375"] },
  { grade: 5, problem: "Một cửa hàng có 45 kg gạo, đã bán $\\frac{2}{5}$ số gạo. Hỏi cửa hàng còn lại bao nhiêu ki-lô-gam gạo?", expected: ["27"] },
  { grade: 6, problem: "Tìm ƯCLN(36, 48).", expected: ["12"] },
  { grade: 6, problem: "Tính: $\\frac{2}{3} + \\frac{1}{4}$", expected: ["11/12"] },
  { grade: 7, problem: "Tìm x, biết: 3x - 7 = 2x + 5", expected: ["12"] },
  { grade: 7, problem: "Ba số a, b, c tỉ lệ với 2; 3; 5 và a + b + c = 50. Tìm a, b, c.", expected: ["10", "15", "25"] },
  { grade: 8, problem: "Tam giác ABC vuông tại A có AB = 6 cm, AC = 8 cm. Tính độ dài cạnh BC.", expected: ["10"] },
  { grade: 8, problem: "Giải phương trình: 2(x - 3) = x + 4", expected: ["10"] },
  { grade: 9, problem: "Giải hệ phương trình: x + y = 7 và x - y = 1", expected: ["4", "3"] },
  { grade: 10, problem: "Giải bất phương trình: 2x - 5 > 3", expected: ["4"] },
  { grade: 11, problem: "Cho hàm số $y = x^3 + 2x$. Tính $y'(2)$.", expected: ["14"] },
  // Học sinh lớp 6 nhập đề lớp 11 (ví dụ bài của anh chị): không được từ chối, đáp án phải đúng
  { grade: 6, problem: "Cho hàm số $y = x^3 + 2x$. Tính $y'(2)$.", expected: ["14"] },
];
