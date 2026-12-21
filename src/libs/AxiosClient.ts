/**
 * Cấu hình Axios Client tập trung kết nối API Gateway (:8080/api/v1).
 *
 * Tự động gắn Bearer Token và chuẩn hóa phản hồi lỗi thành ApiError.
 */

/* oxlint-disable promise/prefer-await-to-callbacks */
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { create, isAxiosError } from 'axios';
import { getAuthCookie, removeAuthCookie, setAuthCookie } from './AuthCookie';
import { Env } from './Env';

export type ApiErrorOptions<T = unknown> = {
  status?: number;
  code?: string;
  details?: T;
};

type ApiEnvelope = {
  success: boolean;
  statusCode: number;
  message: string;
  data: unknown;
};

export type AxiosResponseWithMeta<T = unknown> = AxiosResponse<T> & {
  meta?: Record<string, unknown>;
};

const isApiEnvelope = (data: unknown): data is ApiEnvelope =>
  data !== null &&
  typeof data === 'object' &&
  'success' in data &&
  typeof data.success === 'boolean' &&
  'statusCode' in data &&
  typeof data.statusCode === 'number' &&
  'message' in data &&
  typeof data.message === 'string' &&
  'data' in data;

export const unwrapApiResponse = (data: unknown): unknown => {
  if (!isApiEnvelope(data)) {
    return data;
  }
  if (!data.success) {
    throw new Error(data.message || `API request failed (${data.statusCode})`);
  }
  return data.data;
};

/**
 * Lớp lỗi chuẩn hóa đại diện cho các lỗi trả về từ API Gateway.
 */
export class ApiError<T = unknown> extends Error {
  public readonly status: number;

  public readonly code?: string;

  public readonly details?: T;

  /**
   * Khởi tạo đối tượng ApiError chuẩn hóa.
   *
   * @param message - Thông điệp lỗi giải thích nguyên nhân.
   * @param options - Các thuộc tính bổ sung như mã HTTP status, error code và details.
   */
  public constructor(message: string, options?: ApiErrorOptions<T>) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status ?? 500;
    this.code = options?.code;
    this.details = options?.details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null;

type ParsedErrorPayload = {
  message?: string;
  code?: string;
  details?: unknown;
};

const extractBackendError = (data: Record<string, unknown>): ParsedErrorPayload => {
  if (isRecord(data.error)) {
    const { message: errMessage, errorCode, details } = data.error;
    return {
      message: typeof errMessage === 'string' && errMessage.length > 0 ? errMessage : undefined,
      code: typeof errorCode === 'string' && errorCode.length > 0 ? errorCode : undefined,
      details,
    };
  }

  const { message: apiMessage, error: apiError, code: apiCode, errorCode: flatErrorCode } = data;
  let message: string | undefined;
  if (typeof apiMessage === 'string' && apiMessage.length > 0) {
    message = apiMessage;
  } else if (typeof apiError === 'string' && apiError.length > 0) {
    message = apiError;
  }

  let resolvedCode: string | undefined;
  if (typeof flatErrorCode === 'string' && flatErrorCode.length > 0) {
    resolvedCode = flatErrorCode;
  } else if (typeof apiCode === 'string' && apiCode.length > 0) {
    resolvedCode = apiCode;
  }

  return {
    message,
    code: resolvedCode,
    details: data,
  };
};

/**
 * Chuẩn hóa lỗi chưa biết hoặc lỗi Axios thành đối tượng ApiError đồng nhất.
 *
 * @param error - Đối tượng lỗi bắt được từ try/catch hoặc interceptor.
 * @returns Đối tượng ApiError đã được chuẩn hóa.
 */
export const normalizeApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (isAxiosError(error)) {
    const status = error.response?.status ?? 500;
    const responseData = error.response?.data;
    let message = error.message ?? 'Lỗi kết nối tới API Gateway';
    let { code } = error;
    let details: unknown = responseData;

    if (isRecord(responseData)) {
      const {
        message: parsedMessage,
        code: parsedCode,
        details: parsedDetails,
      } = extractBackendError(responseData);
      if (parsedMessage) {
        message = parsedMessage;
      }
      if (parsedCode) {
        code = parsedCode;
      }
      if (parsedDetails !== undefined) {
        details = parsedDetails;
      }
    }

    return new ApiError(message, {
      status,
      code,
      details,
    });
  }

  if (error instanceof Error) {
    return new ApiError(error.message, { status: 500 });
  }

  return new ApiError(typeof error === 'string' ? error : 'Lỗi không xác định', { status: 500 });
};

export type CreateAxiosClientOptions = {
  baseURL?: string;
  timeout?: number;
  withCredentials?: boolean;
};

export const normalizeBaseUrl = (rawUrl?: string): string => {
  if (!rawUrl) {
    return '/api/v1';
  }
  const clean = rawUrl.replace(/\/+$/u, '');
  if (clean.endsWith('/api/v1')) {
    return clean;
  }
  if (clean.endsWith('/api')) {
    return `${clean}/v1`;
  }
  return `${clean}/api/v1`;
};

const normalizeRequestUrl = (url?: string): string | undefined => {
  if (!url) {
    return url;
  }
  if (url === '/api/v1' || url === '/v1' || url === '/api') {
    return '/';
  }
  if (url.startsWith('/api/v1/')) {
    return url.replace('/api/v1/', '/');
  }
  if (url.startsWith('/v1/')) {
    return url.replace('/v1/', '/');
  }
  if (url.startsWith('/api/')) {
    return url.replace('/api/', '/');
  }
  return url;
};

const LOGIN_PATH = '/dang-nhap';

/**
 * Đọc Access Token đang lưu ở trình duyệt.
 *
 * @returns Access Token, hoặc `null` khi chưa đăng nhập.
 */
export const readAccessToken = (): string | null =>
  localStorage.getItem('token') ??
  localStorage.getItem('auth_token') ??
  sessionStorage.getItem('token') ??
  getAuthCookie();

/** Request đã được thử lại sau khi refresh token, để không lặp vô hạn khi vẫn bị 401. */
const retriedRequests = new WeakSet<InternalAxiosRequestConfig>();

/**
 * Endpoint xác thực (đăng nhập, đăng ký, refresh...) tự xử lý 401, trừ `/auth/me`.
 *
 * @param url - Đường dẫn request đã chuẩn hóa.
 * @returns `true` nếu là endpoint xác thực.
 */
const isAuthEndpoint = (url?: string): boolean =>
  url !== undefined && url.startsWith('/auth/') && url !== '/auth/me';

const isRefreshResult = (data: unknown): data is { token: string; refreshToken: string } =>
  isRecord(data) && typeof data.token === 'string' && typeof data.refreshToken === 'string';

/**
 * Gọi `POST /auth/refresh` bằng Refresh Token đã lưu và lưu lại cặp token mới.
 *
 * @param baseURL - Base URL của API Gateway.
 * @returns Access Token mới, hoặc `null` khi không có Refresh Token hoặc refresh thất bại.
 */
const requestNewAccessToken = async (baseURL: string): Promise<string | null> => {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) {
    return null;
  }
  try {
    const response = await create({ baseURL }).post<unknown>('/auth/refresh', undefined, {
      headers: { Authorization: `Bearer ${refreshToken}` },
    });
    const data = unwrapApiResponse(response.data);
    if (!isRefreshResult(data)) {
      return null;
    }
    localStorage.setItem('token', data.token);
    localStorage.setItem('refreshToken', data.refreshToken);
    setAuthCookie(data.token);
    return data.token;
  } catch {
    return null;
  }
};

let pendingRefresh: Promise<string | null> | null = null;

/**
 * Lấy Access Token mới bằng Refresh Token; nhiều request cùng bị 401 sẽ dùng chung một lần refresh.
 *
 * @param baseURL - Base URL của API Gateway.
 * @returns Access Token mới, hoặc `null` khi không refresh được.
 */
const refreshAccessToken = async (baseURL: string): Promise<string | null> => {
  pendingRefresh ??= requestNewAccessToken(baseURL);
  const token = await pendingRefresh;
  pendingRefresh = null;
  return token;
};

/**
 * Xóa phiên đăng nhập đã hết hạn và chuyển về trang đăng nhập.
 */
const redirectToLogin = (): void => {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('auth_user');
  removeAuthCookie();
  if (window.location.pathname !== LOGIN_PATH) {
    window.location.assign(LOGIN_PATH);
  }
};

/**
 * Làm mới Access Token cho request gọi bằng `fetch` bị 401; không làm mới được thì về trang đăng nhập.
 *
 * @returns Access Token mới, hoặc `null` khi phiên đăng nhập đã hết.
 */
export const renewAccessTokenOrLogout = async (): Promise<string | null> => {
  const token = await refreshAccessToken(normalizeBaseUrl(Env.NEXT_PUBLIC_API_GATEWAY_URL));
  if (!token) {
    redirectToLogin();
  }
  return token;
};

/**
 * Khởi tạo và cấu hình Axios HTTP client kết nối API Gateway.
 *
 * @param options - Tùy chọn cấu hình ghi đè như baseURL, timeout.
 * @returns Instance Axios đã cấu hình interceptors.
 */
export const createAxiosClient = (options?: CreateAxiosClientOptions): AxiosInstance => {
  const baseURL = normalizeBaseUrl(options?.baseURL ?? Env.NEXT_PUBLIC_API_GATEWAY_URL);
  const instance = create({
    baseURL,
    timeout: options?.timeout ?? 18_000,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    withCredentials: options?.withCredentials ?? false,
  });

  // Request Interceptor: Chuẩn hóa đường dẫn đảm bảo luôn tới /api/v1 và tự động đính kèm token xác thực nếu có
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if (config.url) {
        config.url = normalizeRequestUrl(config.url);
      }
      if (typeof window !== 'undefined') {
        const token = readAccessToken();
        if (token && config.headers && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
      return config;
    },
    (error: unknown) => {
      throw normalizeApiError(error);
    },
  );

  // Response Interceptor: Tự động unwrap envelope ApiResponse { success: true, data } và chuẩn hóa lỗi
  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      const rawMeta =
        isRecord(response.data) && isRecord(response.data.meta) ? response.data.meta : undefined;
      response.data = unwrapApiResponse(response.data);
      if (isRecord(response.data) && response.data.success === true && 'data' in response.data) {
        const nestedMeta = isRecord(response.data.meta) ? response.data.meta : undefined;
        const envelopeMessage =
          typeof response.data.message === 'string' ? response.data.message : undefined;
        response.data = response.data.data;
        if (isRecord(response.data) && envelopeMessage && !('message' in response.data)) {
          response.data.message = envelopeMessage;
        }
        if (nestedMeta) {
          (response as AxiosResponseWithMeta).meta = nestedMeta;
        }
      }
      if (rawMeta && !(response as AxiosResponseWithMeta).meta) {
        (response as AxiosResponseWithMeta).meta = rawMeta;
      }
      return response;
    },
    // Response 401: thử refresh token một lần rồi gửi lại request; không được thì về trang đăng nhập
    async (error: unknown) => {
      const apiError = normalizeApiError(error);
      const config = isAxiosError(error) ? error.config : undefined;
      if (
        apiError.status !== 401 ||
        !config ||
        typeof window === 'undefined' ||
        retriedRequests.has(config) ||
        isAuthEndpoint(config.url) ||
        !readAccessToken()
      ) {
        throw apiError;
      }

      const newToken = await refreshAccessToken(baseURL);
      if (!newToken) {
        redirectToLogin();
        throw apiError;
      }
      retriedRequests.add(config);
      config.headers.Authorization = `Bearer ${newToken}`;
      return await instance(config);
    },
  );

  return instance;
};

/**
 * Singleton Axios HTTP Client dùng chung cho toàn bộ các cuộc gọi API Gateway trong dự án.
 */
export const axiosClient = createAxiosClient();
