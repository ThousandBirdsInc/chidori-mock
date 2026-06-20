import { describe, expect, it } from "vitest";
import { createLinearClient, createLinearMock, demoSeed, handleLinearApiRequest } from "../index";
import { LinearMockError } from "../errors";

describe("LinearMock service", () => {
  it("creates isolated seeded mock instances", () => {
    const first = createLinearMock({ now: "2026-06-01T17:30:00.000Z", seed: demoSeed });
    const second = createLinearMock({ now: "2026-06-01T17:30:00.000Z", seed: demoSeed });

    first.createIssue({ teamId: "team_eng", title: "Only first" });

    expect(first.issues({ teamId: "team_eng" }).nodes).toHaveLength(3);
    expect(second.issues({ teamId: "team_eng" }).nodes).toHaveLength(2);
  });

  it("lists core workspace entities", () => {
    const mock = createLinearMock({ seed: demoSeed });

    expect(mock.viewer().email).toBe("ada@example.com");
    expect(mock.teams().nodes.map((team) => team.key)).toEqual(["ENG", "OPS"]);
    expect(mock.workflowStates("team_eng").nodes.map((state) => state.name)).toEqual(["Backlog", "Todo", "In Progress", "Done"]);
    expect(mock.projects().nodes[0].name).toBe("Customer Launch");
  });

  it("creates, updates, completes, archives, and filters issues", () => {
    const mock = createLinearMock({ now: "2026-06-01T17:30:00.000Z", seed: demoSeed });

    const created = mock.createIssue({
      teamId: "team_eng",
      title: "Write release notes",
      assigneeId: "usr_grace",
      labelIds: ["label_launch"],
    });

    expect(created.issue.identifier).toBe("ENG-3");
    expect(created.issue.stateId).toBe("state_eng_todo");

    const updated = mock.updateIssue(created.issue.id, {
      stateId: "state_eng_done",
      priority: 1,
      description: "Publish release notes before launch.",
    });
    expect(updated.issue.completedAt).toBe("2026-06-01T17:30:00.000Z");
    expect(updated.issue.priority).toBe(1);

    expect(mock.issues({ query: "release notes" }).nodes[0].id).toBe(created.issue.id);

    mock.archiveIssue(created.issue.id);
    expect(mock.issues({ teamId: "team_eng" }).nodes.map((issue) => issue.id)).not.toContain(created.issue.id);
    expect(mock.issues({ teamId: "team_eng", includeArchived: true }).nodes.map((issue) => issue.id)).toContain(created.issue.id);
  });

  it("adds comments to issues", () => {
    const mock = createLinearMock({ now: "2026-06-01T17:30:00.000Z", seed: demoSeed });

    const result = mock.createComment({ issueId: "ENG-1", body: "Looks good." });

    expect(result.comment.issueId).toBe("iss_eng_1");
    expect(mock.comments("ENG-1").nodes.map((comment) => comment.body)).toContain("Looks good.");
  });

  it("validates references", () => {
    const mock = createLinearMock({ seed: demoSeed });

    expect(() => mock.createIssue({ teamId: "missing", title: "Bad" })).toThrow(LinearMockError);
    expect(() => mock.updateIssue("ENG-1", { stateId: "state_ops_done" })).toThrow("Workflow state belongs to a different team");
  });
});

describe("Linear client facade", () => {
  it("supports common client operations", async () => {
    const mock = createLinearMock({ seed: demoSeed });
    const client = createLinearClient(mock);

    const created = await client.issueCreate({ teamId: "team_ops", title: "Client-created issue" });
    expect(created.issue.identifier).toBe("OPS-2");

    await client.issueUpdate(created.issue.id, { assigneeId: "usr_grace" });
    expect((await client.issue(created.issue.id)).assigneeId).toBe("usr_grace");

    const graph = await client.graphql("query Issues { issues { nodes { id } } }", { filter: { query: "Client-created" } });
    expect(graph.data?.issues.nodes[0].id).toBe(created.issue.id);
  });
});

describe("Linear GraphQL-style API adapter", () => {
  it("routes common Linear GraphQL operations", () => {
    const mock = createLinearMock({ seed: demoSeed });

    const created = handleLinearApiRequest(mock, {
      method: "POST",
      path: "/graphql",
      body: {
        query: "mutation IssueCreate($input: IssueCreateInput!) { issueCreate(input: $input) { success issue { id identifier } } }",
        variables: { input: { teamId: "team_eng", title: "API issue" } },
      },
    });

    const issue = (created.body as { data: { issueCreate: { issue: { id: string; identifier: string } } } }).data.issueCreate.issue;
    expect(issue.identifier).toBe("ENG-3");

    const listed = handleLinearApiRequest(mock, {
      method: "POST",
      path: "/graphql",
      body: { query: "query Issues { issues { nodes { id } } }", variables: { filter: { query: "API issue" } } },
    });
    expect((listed.body as { data: { issues: { nodes: Array<{ id: string }> } } }).data.issues.nodes[0].id).toBe(issue.id);
  });
});
