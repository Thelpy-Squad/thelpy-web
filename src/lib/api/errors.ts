export type ApiErrorCode =
  | "not_found"
  | "invalid_credentials"
  | "validation"
  | "conflict"
  | "not_implemented"
  | "network";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ApiError";
    this.code = code;
  }
}
