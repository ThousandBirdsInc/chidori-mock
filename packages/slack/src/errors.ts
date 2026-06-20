export class SlackMockError extends Error {
  readonly error: string;

  constructor(error: string, message = error) {
    super(message);
    this.name = "SlackMockError";
    this.error = error;
  }

  toResponse(): { ok: false; error: string } {
    return { ok: false, error: this.error };
  }
}

export function slackError(error: string, message?: string): SlackMockError {
  return new SlackMockError(error, message);
}
