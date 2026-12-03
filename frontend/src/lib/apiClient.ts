// Satu instance axios. Setiap kegagalan menjadi ApiError dengan `kind` dan pesan untuk manusia.
import axios from 'axios';
import { z } from 'zod';
import { env } from './env';
import { clearToken, getToken } from './authToken';

export type ApiErrorKind =
  | 'offline'
  | 'unreachable'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'validation'
  | 'too_many_requests'
  | 'unavailable'
  | 'server'
  | 'invalid_response'
  | 'unknown';

const MESSAGES: Record<ApiErrorKind, string> = {
  offline: 'Perangkat sedang luring. Periksa koneksi internet lalu coba lagi.',
  unreachable: 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.',
  timeout: 'Server terlalu lama merespons. Coba lagi beberapa saat lagi.',
  unauthorized: 'Sesi kamu sudah berakhir. Silakan masuk kembali.',
  forbidden: 'Kamu tidak memiliki akses ke data ini.',
  not_found: 'Data tidak ditemukan. Mungkin sudah dihapus.',
  conflict: 'Data sudah dipakai atau diubah di tempat lain.',
  validation: 'Isian belum sesuai. Periksa kembali lalu coba lagi.',
  too_many_requests: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  unavailable: 'Layanan sedang sibuk. Coba lagi beberapa saat lagi.',
  server: 'Terjadi gangguan di server. Coba lagi beberapa saat lagi.',
  invalid_response: 'Data dari server tidak dapat dibaca. Coba muat ulang halaman.',
  unknown: 'Terjadi kesalahan tak terduga. Coba lagi.',
};

/**
 * Backend UMKM-in menulis pesan error 4xx dalam bahasa Indonesia untuk pengguna
 * (mis. "Email/username atau kata sandi tidak valid"), jadi pesan itu boleh tampil.
 * Pesan 5xx tetap memakai teks bawaan di atas.
 */
const SHOW_SERVER_MESSAGES = true;

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    /** Status HTTP, atau null jika tidak ada respons. */
    readonly status: number | null = null,
    /** Body mentah atau issue zod, untuk log saja. */
    readonly details?: unknown,
    message: string = MESSAGES[kind],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const apiClient = axios.create({
  baseURL: env.NEXT_PUBLIC_API_URL,
  timeout: 20_000,
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 400 || status === 422) return 'validation';
  if (status === 429) return 'too_many_requests';
  if (status === 502 || status === 503) return 'unavailable';
  if (status >= 500) return 'server';
  return 'unknown';
}

function serverMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const message = (data as Record<string, unknown>).message;
  return typeof message === 'string' && message ? message : undefined;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const { status, data } = error.response;
      const kind = kindFromStatus(status);
      const fromServer =
        SHOW_SERVER_MESSAGES && (status < 500 || kind === 'unavailable')
          ? serverMessage(data)
          : undefined;
      return new ApiError(kind, status, data, fromServer ?? MESSAGES[kind]);
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') return new ApiError('timeout');
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return new ApiError(offline ? 'offline' : 'unreachable');
  }
  return new ApiError('unknown', null, error);
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    const apiError = toApiError(error);
    // Token kedaluwarsa atau tidak sah: buang supaya UI kembali ke mode tamu.
    if (apiError.kind === 'unauthorized' && error.config?.headers?.Authorization) clearToken();
    return Promise.reject(apiError);
  },
);

/** Validasi body respons. Bentuk yang tidak cocok adalah error, bukan ditambal dengan default. */
export function parseResponse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    if (process.env.NODE_ENV !== 'production') console.error('[api] respons tidak valid', result.error.issues);
    throw new ApiError('invalid_response', null, result.error.issues);
  }
  return result.data;
}

/** Amplop standar backend: { success, message, data }. */
export function envelope<T extends z.ZodType>(data: T) {
  return z.object({ success: z.boolean(), message: z.string(), data });
}

export const paginationMetaSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total_items: z.number(),
  total_pages: z.number(),
});

/** Amplop koleksi: { success, message, data: [], meta }. */
export function pagedEnvelope<T extends z.ZodType>(item: T) {
  return z.object({
    success: z.boolean(),
    message: z.string(),
    data: z.array(item),
    meta: paginationMetaSchema,
  });
}
