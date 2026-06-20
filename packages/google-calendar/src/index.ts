export { handleGoogleCalendarApiRequest } from "./api";
export type { MockApiRequest, MockApiResponse } from "./api";
export { createGoogleCalendarClient } from "./client";
export { GoogleCalendarMockError } from "./errors";
export { GoogleCalendarMock } from "./service";
import { GoogleCalendarMock } from "./service";
export { demoCalendars, demoEvents, demoSeed, demoUser, resetGoogleCalendarMock, seedGoogleCalendarState } from "./seed";
export type * from "./types";

export function createGoogleCalendarMock(...args: ConstructorParameters<typeof GoogleCalendarMock>): GoogleCalendarMock {
  return new GoogleCalendarMock(...args);
}
