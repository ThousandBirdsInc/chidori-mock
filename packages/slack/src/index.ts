export { handleSlackApiRequest } from "./api";
export type { SlackApiRequest, SlackApiResponse } from "./api";
export { createSlackClient } from "./client";
export { SlackMockError } from "./errors";
export { asSlackResponse, SlackMock } from "./service";
import { SlackMock } from "./service";
export { demoChannels, demoFiles, demoMessages, demoSeed, demoTeam, demoUsers } from "./seed";
export type * from "./types";

export function createSlackMock(...args: ConstructorParameters<typeof SlackMock>): SlackMock {
  return new SlackMock(...args);
}
