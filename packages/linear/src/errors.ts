export class LinearMockError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "LinearMockError";
    this.code = code;
  }

  toGraphQLError() {
    return { message: this.message, extensions: { code: this.code } };
  }
}

export function notFound(message: string): LinearMockError {
  return new LinearMockError("NOT_FOUND", message);
}

export function badRequest(message: string): LinearMockError {
  return new LinearMockError("BAD_REQUEST", message);
}
