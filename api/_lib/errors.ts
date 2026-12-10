export class ApiHttpError extends Error {
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(status: number, message: string, details?: Record<string, string[]>) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiHttpError {
  return error instanceof ApiHttpError;
}
