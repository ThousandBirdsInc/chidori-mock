export class SalesforceMockError extends Error {
  readonly status: number;
  readonly errorCode: string;
  readonly fields: string[];

  constructor(status: number, errorCode: string, message: string, fields: string[] = []) {
    super(message);
    this.name = "SalesforceMockError";
    this.status = status;
    this.errorCode = errorCode;
    this.fields = fields;
  }

  toJSON() {
    return [{ message: this.message, errorCode: this.errorCode, fields: this.fields }];
  }
}

export function invalidField(message: string, fields: string[] = []): SalesforceMockError {
  return new SalesforceMockError(400, "INVALID_FIELD", message, fields);
}

export function requiredFieldMissing(field: string): SalesforceMockError {
  return new SalesforceMockError(400, "REQUIRED_FIELD_MISSING", `Required fields are missing: [${field}]`, [field]);
}

export function malformedQuery(message: string): SalesforceMockError {
  return new SalesforceMockError(400, "MALFORMED_QUERY", message);
}

export function notFound(type: string, id: string): SalesforceMockError {
  return new SalesforceMockError(404, "NOT_FOUND", `The requested resource does not exist: ${type}/${id}`);
}
