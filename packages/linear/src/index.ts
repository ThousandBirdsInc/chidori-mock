export { handleLinearApiRequest } from "./api";
export type { LinearApiRequest, LinearApiResponse } from "./api";
export { createLinearClient } from "./client";
export { LinearMockError } from "./errors";
export { LinearMock } from "./service";
import { LinearMock } from "./service";
export { demoComments, demoCycles, demoIssues, demoLabels, demoProjects, demoSeed, demoStates, demoTeams, demoUsers } from "./seed";
export type * from "./types";

export function createLinearMock(...args: ConstructorParameters<typeof LinearMock>): LinearMock {
  return new LinearMock(...args);
}
