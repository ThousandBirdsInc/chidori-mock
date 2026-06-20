export type LinearWorkflowType = "backlog" | "unstarted" | "started" | "completed" | "canceled";
export type LinearPriority = 0 | 1 | 2 | 3 | 4;

export interface LinearUser {
  id: string;
  name: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  active: boolean;
}

export interface LinearTeam {
  id: string;
  key: string;
  name: string;
  description?: string;
  issueCount: number;
}

export interface LinearWorkflowState {
  id: string;
  teamId: string;
  name: string;
  type: LinearWorkflowType;
  position: number;
  color: string;
}

export interface LinearProject {
  id: string;
  teamIds: string[];
  name: string;
  description?: string;
  state: "planned" | "started" | "paused" | "completed" | "canceled";
  leadId?: string;
  targetDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LinearCycle {
  id: string;
  teamId: string;
  name: string;
  number: number;
  startsAt: string;
  endsAt: string;
  completedAt?: string;
}

export interface LinearLabel {
  id: string;
  teamId?: string;
  name: string;
  color: string;
  description?: string;
}

export interface LinearIssue {
  id: string;
  identifier: string;
  number: number;
  teamId: string;
  title: string;
  description?: string;
  priority: LinearPriority;
  estimate?: number;
  stateId: string;
  assigneeId?: string;
  creatorId: string;
  projectId?: string;
  cycleId?: string;
  labelIds: string[];
  parentId?: string;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  canceledAt?: string;
}

export interface LinearComment {
  id: string;
  issueId: string;
  userId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface LinearMockOptions {
  currentUser?: Partial<LinearUser>;
  now?: string | Date;
  seed?: LinearSeed;
}

export interface LinearSeed {
  users?: LinearUser[];
  teams?: LinearTeam[];
  states?: LinearWorkflowState[];
  projects?: LinearProject[];
  cycles?: LinearCycle[];
  labels?: LinearLabel[];
  issues?: LinearIssue[];
  comments?: LinearComment[];
  currentUserId?: string;
}

export interface LinearSnapshot {
  users: LinearUser[];
  teams: LinearTeam[];
  states: LinearWorkflowState[];
  projects: LinearProject[];
  cycles: LinearCycle[];
  labels: LinearLabel[];
  issues: LinearIssue[];
  comments: LinearComment[];
  currentUserId: string;
}

export interface LinearConnection<T> {
  nodes: T[];
  pageInfo: {
    hasNextPage: boolean;
    endCursor?: string;
  };
}

export interface LinearIssueCreateInput {
  teamId: string;
  title: string;
  description?: string;
  priority?: LinearPriority;
  estimate?: number;
  stateId?: string;
  assigneeId?: string;
  projectId?: string;
  cycleId?: string;
  labelIds?: string[];
  parentId?: string;
}

export interface LinearIssueUpdateInput extends Partial<Omit<LinearIssueCreateInput, "teamId">> {
  archivedAt?: string | null;
}

export interface LinearCommentCreateInput {
  issueId: string;
  body: string;
  userId?: string;
}
