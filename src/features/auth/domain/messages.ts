import { isAxiosError } from 'axios';
import { getErrorMessage, type ApiErrorBody } from '@/services/apiError';
// Exact presentation mappings from Web src/auth/Login.jsx; no authentication changes.
export function getPasswordLoginMessage(error: unknown) {
  if (isAxiosError<ApiErrorBody>(error)) {
    if (error.response?.status === 429) return 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ trong giây lát.';
    if (error.response?.data?.errorCode === 'INVALID_CREDENTIALS') return 'Thư điện tử hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.';
  }
  return getErrorMessage(error, 'Đăng nhập thất bại. Vui lòng thử lại.');
}
const googleErrors: Record<string, string> = {
  REGISTRATION_REQUIRED: 'Thư điện tử của bạn chưa có trong danh sách đồ án được nhập từ phòng đào tạo.',
  ACCOUNT_NOT_PROVISIONED: 'Tài khoản chưa được cấp quyền. Vui lòng liên hệ Quản trị viên.',
  GOOGLE_NOT_CONFIGURED: 'Máy chủ chưa cấu hình đăng nhập Google.',
  GOOGLE_UNAVAILABLE: 'Không kết nối được Google lúc này, vui lòng thử lại.',
  GOOGLE_SIGN_IN_FAILED: 'Xác thực Google thất bại, vui lòng thử lại.',
};
export function getGoogleLoginMessage(error: unknown) {
  if (isAxiosError<ApiErrorBody>(error)) {
    const code = error.response?.data?.errorCode;
    if (code && googleErrors[code]) return googleErrors[code];
  }
  return getErrorMessage(error, 'Đăng nhập Google thất bại. Thư điện tử của bạn phải nằm trong danh sách đồ án được cấp phép.');
}
