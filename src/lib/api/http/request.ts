import { readSessionCookie } from "../../auth/cookie";
import { ApiError, type ApiErrorCode } from "../errors";

export interface BackendProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
}

export class HttpError extends ApiError {
  readonly status: number;
  readonly backendCode?: string;

  constructor(status: number, code: ApiErrorCode, message?: string, backendCode?: string) {
    super(code, message);
    this.name = "HttpError";
    this.status = status;
    this.backendCode = backendCode;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  skipAuthHeader?: boolean;
}

export type HttpRequester = <T>(path: string, options?: RequestOptions) => Promise<T>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function mapStatusToErrorCode(status: number, backendCode?: string): ApiErrorCode {
  if (status === 401 || status === 403 || backendCode === "INVALID_CREDENTIALS" || backendCode === "INVALID_REFRESH") {
    return "invalid_credentials";
  }
  if (status === 404 || backendCode === "NOT_FOUND" || backendCode === "INVALID_CODE") {
    return "not_found";
  }
  if (status === 409 || status === 410 || backendCode === "THERAPY_ENDED" || backendCode === "DUPLICATE_RESOURCE" || backendCode === "EXPIRED_CODE") {
    return "conflict";
  }
  if (status === 400 || status === 422 || backendCode === "VALIDATION_ERROR" || backendCode === "INVALID_INPUT") {
    return "validation";
  }
  return "network";
}

function tryParseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export function createHttpRequester(baseUrl: string): HttpRequester {
  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");

  return async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (!normalizedBase) {
      throw new ApiError("network", "Brak skonfigurowanego adresu API (NEXT_PUBLIC_API_URL).");
    }

    const url = `${normalizedBase}${path.startsWith("/") ? path : `/${path}`}`;
    const headers = new Headers();
    headers.set("Accept", "application/json");

    const hasBody = options.body !== undefined;
    if (hasBody) {
      headers.set("Content-Type", "application/json");
    }

    const token = options.skipAuthHeader ? null : readSessionCookie();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body: hasBody ? JSON.stringify(options.body) : undefined,
        credentials: "include",
      });
    } catch {
      throw new ApiError("network", "Nie można połączyć się z serwerem.");
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const rawText = await response.text();
    const parsed = rawText.trim() !== "" ? tryParseJson(rawText) : { ok: true as const, value: undefined };

    if (!response.ok) {
      let detail: string | undefined;
      let title: string | undefined;
      let backendCode: string | undefined;

      if (parsed.ok && isRecord(parsed.value)) {
        if (typeof parsed.value.detail === "string") detail = parsed.value.detail;
        if (typeof parsed.value.title === "string") title = parsed.value.title;
        if (typeof parsed.value.code === "string") backendCode = parsed.value.code;
      }

      const apiCode = mapStatusToErrorCode(response.status, backendCode);
      const message = detail || title || `Błąd serwera (HTTP ${response.status}).`;
      throw new HttpError(response.status, apiCode, message, backendCode);
    }

    if (!parsed.ok) {
      throw new ApiError("network", "Nieprawidłowa odpowiedź serwera.");
    }

    return parsed.value as T;
  };
}
