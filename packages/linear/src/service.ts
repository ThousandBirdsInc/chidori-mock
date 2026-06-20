import { badRequest, LinearMockError, notFound } from "./errors";
import { applySnapshot, clone, createStore, emit, snapshot, type LinearMockStore } from "./state";
import type {
  LinearComment,
  LinearCommentCreateInput,
  LinearConnection,
  LinearIssue,
  LinearIssueCreateInput,
  LinearIssueUpdateInput,
  LinearMockOptions,
  LinearSnapshot,
  LinearWorkflowState,
} from "./types";

export class LinearMock {
  readonly store: LinearMockStore;
  private readonly initialSnapshot: LinearSnapshot;

  constructor(options: LinearMockOptions = {}) {
    this.store = createStore(options);
    this.initialSnapshot = snapshot(this.store);
  }

  subscribe(listener: () => void): () => void {
    this.store.listeners.add(listener);
    return () => this.store.listeners.delete(listener);
  }

  snapshot(): LinearSnapshot {
    return snapshot(this.store);
  }

  reset(seed?: LinearSnapshot): void {
    applySnapshot(this.store, seed ?? this.initialSnapshot);
  }

  viewer() {
    return clone(this.requireUser(this.store.currentUserId));
  }

  users(): LinearConnection<ReturnType<LinearMock["viewer"]>> {
    return connection(Array.from(this.store.users.values()).filter((user) => user.active).map(clone));
  }

  teams() {
    return connection(Array.from(this.store.teams.values()).map(clone));
  }

  workflowStates(teamId?: string) {
    return connection(
      Array.from(this.store.states.values())
        .filter((state) => !teamId || state.teamId === teamId)
        .sort((a, b) => a.position - b.position)
        .map(clone),
    );
  }

  projects() {
    return connection(Array.from(this.store.projects.values()).map(clone));
  }

  cycles(teamId?: string) {
    return connection(Array.from(this.store.cycles.values()).filter((cycle) => !teamId || cycle.teamId === teamId).map(clone));
  }

  labels(teamId?: string) {
    return connection(Array.from(this.store.labels.values()).filter((label) => !teamId || !label.teamId || label.teamId === teamId).map(clone));
  }

  issues(filter: { teamId?: string; assigneeId?: string; stateId?: string; projectId?: string; cycleId?: string; query?: string; includeArchived?: boolean } = {}) {
    const query = filter.query?.toLowerCase();
    return connection(
      Array.from(this.store.issues.values())
        .filter((issue) => filter.includeArchived || !issue.archivedAt)
        .filter((issue) => !filter.teamId || issue.teamId === filter.teamId)
        .filter((issue) => !filter.assigneeId || issue.assigneeId === filter.assigneeId)
        .filter((issue) => !filter.stateId || issue.stateId === filter.stateId)
        .filter((issue) => !filter.projectId || issue.projectId === filter.projectId)
        .filter((issue) => !filter.cycleId || issue.cycleId === filter.cycleId)
        .filter((issue) => !query || `${issue.identifier} ${issue.title} ${issue.description ?? ""}`.toLowerCase().includes(query))
        .sort((a, b) => b.number - a.number)
        .map(clone),
    );
  }

  issue(idOrIdentifier: string): LinearIssue {
    const issue = Array.from(this.store.issues.values()).find((item) => item.id === idOrIdentifier || item.identifier === idOrIdentifier);
    if (!issue) throw notFound(`Issue not found: ${idOrIdentifier}`);
    return clone(issue);
  }

  createIssue(input: LinearIssueCreateInput): { success: true; issue: LinearIssue } {
    if (!input.title) throw badRequest("Issue title is required");
    const team = this.store.teams.get(input.teamId);
    if (!team) throw notFound(`Team not found: ${input.teamId}`);
    if (input.assigneeId) this.requireUser(input.assigneeId);
    const state = input.stateId ? this.requireState(input.stateId) : this.defaultState(input.teamId);
    const now = this.store.now().toISOString();
    const number = this.store.nextIssueNumber(team.key);
    const issue: LinearIssue = {
      id: this.store.nextId("iss"),
      identifier: `${team.key}-${number}`,
      number,
      teamId: team.id,
      title: input.title,
      description: input.description,
      priority: input.priority ?? 0,
      estimate: input.estimate,
      stateId: state.id,
      assigneeId: input.assigneeId,
      creatorId: this.store.currentUserId,
      projectId: input.projectId,
      cycleId: input.cycleId,
      labelIds: input.labelIds ?? [],
      parentId: input.parentId,
      createdAt: now,
      updatedAt: now,
      completedAt: state.type === "completed" ? now : undefined,
      canceledAt: state.type === "canceled" ? now : undefined,
    };
    this.validateIssueReferences(issue);
    this.store.issues.set(issue.id, issue);
    emit(this.store);
    return { success: true, issue: clone(issue) };
  }

  updateIssue(idOrIdentifier: string, input: LinearIssueUpdateInput): { success: true; issue: LinearIssue } {
    const existing = this.issueRef(idOrIdentifier);
    const now = this.store.now().toISOString();
    const next: LinearIssue = {
      ...existing,
      ...input,
      labelIds: input.labelIds ?? existing.labelIds,
      updatedAt: now,
      archivedAt: input.archivedAt === null ? undefined : input.archivedAt ?? existing.archivedAt,
    };
    if (input.stateId && input.stateId !== existing.stateId) {
      const state = this.requireState(input.stateId);
      next.completedAt = state.type === "completed" ? now : undefined;
      next.canceledAt = state.type === "canceled" ? now : undefined;
    }
    this.validateIssueReferences(next);
    this.store.issues.set(existing.id, next);
    emit(this.store);
    return { success: true, issue: clone(next) };
  }

  archiveIssue(idOrIdentifier: string): { success: true; issue: LinearIssue } {
    return this.updateIssue(idOrIdentifier, { archivedAt: this.store.now().toISOString() });
  }

  createComment(input: LinearCommentCreateInput): { success: true; comment: LinearComment } {
    if (!input.body) throw badRequest("Comment body is required");
    const issue = this.issueRef(input.issueId);
    const userId = input.userId ?? this.store.currentUserId;
    this.requireUser(userId);
    const now = this.store.now().toISOString();
    const comment: LinearComment = {
      id: this.store.nextId("com"),
      issueId: issue.id,
      userId,
      body: input.body,
      createdAt: now,
      updatedAt: now,
    };
    this.store.comments.set(comment.id, comment);
    emit(this.store);
    return { success: true, comment: clone(comment) };
  }

  comments(issueId?: string) {
    const issue = issueId ? this.issueRef(issueId) : undefined;
    return connection(Array.from(this.store.comments.values()).filter((comment) => !issue || comment.issueId === issue.id).map(clone));
  }

  executeGraphQL(query: string, variables: Record<string, unknown> = {}) {
    try {
      return { data: this.routeGraphQL(query, variables) };
    } catch (error) {
      if (error instanceof LinearMockError) {
        return { data: null, errors: [error.toGraphQLError()] };
      }
      throw error;
    }
  }

  private routeGraphQL(query: string, variables: Record<string, unknown>) {
    if (query.includes("viewer")) return { viewer: this.viewer() };
    if (query.includes("teams")) return { teams: this.teams() };
    if (query.includes("workflowStates")) return { workflowStates: this.workflowStates(variables.teamId as string | undefined) };
    if (query.includes("projects")) return { projects: this.projects() };
    if (query.includes("cycles")) return { cycles: this.cycles(variables.teamId as string | undefined) };
    if (query.includes("issueCreate")) return { issueCreate: this.createIssue(variables.input as LinearIssueCreateInput) };
    if (query.includes("issueUpdate")) return { issueUpdate: this.updateIssue(String(variables.id), variables.input as LinearIssueUpdateInput) };
    if (query.includes("issueArchive")) return { issueArchive: this.archiveIssue(String(variables.id)) };
    if (query.includes("commentCreate")) return { commentCreate: this.createComment(variables.input as LinearCommentCreateInput) };
    if (query.includes("issue(")) return { issue: this.issue(String(variables.id)) };
    if (query.includes("issues")) return { issues: this.issues((variables.filter as Parameters<LinearMock["issues"]>[0]) ?? {}) };
    if (query.includes("comments")) return { comments: this.comments(variables.issueId as string | undefined) };
    throw badRequest("Unsupported Linear mock GraphQL operation");
  }

  private issueRef(idOrIdentifier: string): LinearIssue {
    const issue = Array.from(this.store.issues.values()).find((item) => item.id === idOrIdentifier || item.identifier === idOrIdentifier);
    if (!issue) throw notFound(`Issue not found: ${idOrIdentifier}`);
    return issue;
  }

  private requireUser(id: string) {
    const user = this.store.users.get(id);
    if (!user || !user.active) throw notFound(`User not found: ${id}`);
    return user;
  }

  private requireState(id: string): LinearWorkflowState {
    const state = this.store.states.get(id);
    if (!state) throw notFound(`Workflow state not found: ${id}`);
    return state;
  }

  private defaultState(teamId: string): LinearWorkflowState {
    const state = Array.from(this.store.states.values()).find((item) => item.teamId === teamId && item.type === "unstarted");
    if (!state) throw notFound(`Default workflow state not found for team: ${teamId}`);
    return state;
  }

  private validateIssueReferences(issue: LinearIssue): void {
    if (!this.store.teams.has(issue.teamId)) throw notFound(`Team not found: ${issue.teamId}`);
    const state = this.requireState(issue.stateId);
    if (state.teamId !== issue.teamId) throw badRequest("Workflow state belongs to a different team");
    if (issue.assigneeId) this.requireUser(issue.assigneeId);
    if (issue.projectId && !this.store.projects.has(issue.projectId)) throw notFound(`Project not found: ${issue.projectId}`);
    if (issue.cycleId && !this.store.cycles.has(issue.cycleId)) throw notFound(`Cycle not found: ${issue.cycleId}`);
    for (const labelId of issue.labelIds) {
      if (!this.store.labels.has(labelId)) throw notFound(`Label not found: ${labelId}`);
    }
  }
}

function connection<T>(nodes: T[]): LinearConnection<T> {
  return { nodes, pageInfo: { hasNextPage: false, endCursor: nodes.length ? String(nodes.length - 1) : undefined } };
}
