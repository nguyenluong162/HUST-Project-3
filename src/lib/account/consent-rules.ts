/**
 * Quy tắc đồng ý của phụ huynh (FR-AUTH-06, NFR-SEC-07). Hàm thuần để kiểm thử.
 * Chỉ biết năm sinh nên tính thận trọng: năm hiện tại − năm sinh ≤ 16 thì có thể còn dưới 16 tuổi.
 */
export const CONSENT_AGE = 16;

export function needsParentConsent(birthYear: number, currentYear: number) {
  return currentYear - birthYear <= CONSENT_AGE;
}

export function isValidBirthYear(birthYear: number, currentYear: number) {
  return Number.isInteger(birthYear) && birthYear >= currentYear - 25 && birthYear <= currentYear - 5;
}
