export class GoogleCalendarMockError extends Error {
  readonly status: number;
  readonly reason: string;
  readonly errors: Array<{ domain: string; reason: string; message: string }>;

  constructor(status: number, reason: string, message: string) {
    super(message);
    this.name = "GoogleCalendarMockError";
    this.status = status;
    this.reason = reason;
    this.errors = [{ domain: "global", reason, message }];
  }

  toJSON() {
    return {
      error: {
        code: this.status,
        message: this.message,
        errors: this.errors,
      },
    };
  }
}

export function notFound(message: string): GoogleCalendarMockError {
  return new GoogleCalendarMockError(404, "notFound", message);
}

export function badRequest(message: string): GoogleCalendarMockError {
  return new GoogleCalendarMockError(400, "badRequest", message);
}
