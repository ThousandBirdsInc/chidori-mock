export class GmailMockError extends Error {
  readonly status: number;
  readonly reason: string;

  constructor(status: number, reason: string, message: string) {
    super(message);
    this.name = "GmailMockError";
    this.status = status;
    this.reason = reason;
  }

  toJSON() {
    return {
      error: {
        code: this.status,
        message: this.message,
        errors: [{ domain: "global", reason: this.reason, message: this.message }],
      },
    };
  }
}

export function badRequest(message: string): GmailMockError {
  return new GmailMockError(400, "badRequest", message);
}

export function notFound(message: string): GmailMockError {
  return new GmailMockError(404, "notFound", message);
}
