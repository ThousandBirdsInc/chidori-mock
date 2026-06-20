import type { LinearMock } from "./service";
import type { LinearCommentCreateInput, LinearIssueCreateInput, LinearIssueUpdateInput } from "./types";

export function createLinearClient(mock: LinearMock) {
  return {
    viewer: async () => mock.viewer(),
    users: async () => mock.users(),
    teams: async () => mock.teams(),
    workflowStates: async (teamId?: string) => mock.workflowStates(teamId),
    projects: async () => mock.projects(),
    cycles: async (teamId?: string) => mock.cycles(teamId),
    labels: async (teamId?: string) => mock.labels(teamId),
    issues: async (filter?: Parameters<LinearMock["issues"]>[0]) => mock.issues(filter),
    issue: async (idOrIdentifier: string) => mock.issue(idOrIdentifier),
    issueCreate: async (input: LinearIssueCreateInput) => mock.createIssue(input),
    issueUpdate: async (idOrIdentifier: string, input: LinearIssueUpdateInput) => mock.updateIssue(idOrIdentifier, input),
    issueArchive: async (idOrIdentifier: string) => mock.archiveIssue(idOrIdentifier),
    comments: async (issueId?: string) => mock.comments(issueId),
    commentCreate: async (input: LinearCommentCreateInput) => mock.createComment(input),
    graphql: async (query: string, variables?: Record<string, unknown>) => mock.executeGraphQL(query, variables),
  };
}
