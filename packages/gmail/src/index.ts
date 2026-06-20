export { handleGmailApiRequest } from "./api";
export type { GmailApiRequest, GmailApiResponse } from "./api";
export { createGmailClient } from "./client";
export { GmailMockError } from "./errors";
export { decodeBase64Url, encodeBase64Url, GmailMock } from "./service";
import { GmailMock } from "./service";
export { demoDrafts, demoMessages, demoSeed, demoUser } from "./seed";
export type * from "./types";

export function createGmailMock(...args: ConstructorParameters<typeof GmailMock>): GmailMock {
  return new GmailMock(...args);
}
