/** Lỗi nghiệp vụ có mã và HTTP status, chuyển thành `{ error: { code, message } }` (SRS mục 8.2). */
export class AppError extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
