import type {
  LinearComment,
  LinearCycle,
  LinearIssue,
  LinearLabel,
  LinearMockOptions,
  LinearProject,
  LinearSeed,
  LinearSnapshot,
  LinearTeam,
  LinearUser,
  LinearWorkflowState,
} from "./types";

export interface LinearMockStore {
  users: Map<string, LinearUser>;
  teams: Map<string, LinearTeam>;
  states: Map<string, LinearWorkflowState>;
  projects: Map<string, LinearProject>;
  cycles: Map<string, LinearCycle>;
  labels: Map<string, LinearLabel>;
  issues: Map<string, LinearIssue>;
  comments: Map<string, LinearComment>;
  currentUserId: string;
  now(): Date;
  nextId(prefix: string): string;
  nextIssueNumber(teamKey: string): number;
  listeners: Set<() => void>;
}

const defaultUser: LinearUser = {
  id: "usr_agent",
  name: "agent",
  displayName: "Agent User",
  email: "agent@example.com",
  active: true,
};

export function createStore(options: LinearMockOptions = {}): LinearMockStore {
  const fixedNow = options.now ? new Date(options.now) : undefined;
  const user = { ...defaultUser, ...options.currentUser };
  const counters = new Map<string, number>();
  const issueCounters = new Map<string, number>();
  const store: LinearMockStore = {
    users: new Map([[user.id, user]]),
    teams: new Map(),
    states: new Map(),
    projects: new Map(),
    cycles: new Map(),
    labels: new Map(),
    issues: new Map(),
    comments: new Map(),
    currentUserId: user.id,
    now: () => new Date(fixedNow ?? new Date()),
    nextId: (prefix) => {
      const next = (counters.get(prefix) ?? 0) + 1;
      counters.set(prefix, next);
      return `${prefix}_${next.toString(36)}`;
    },
    nextIssueNumber: (teamKey) => {
      const existingMax = Math.max(
        0,
        ...Array.from(store.issues.values())
          .filter((issue) => store.teams.get(issue.teamId)?.key === teamKey)
          .map((issue) => issue.number),
      );
      const next = Math.max(issueCounters.get(teamKey) ?? 0, existingMax) + 1;
      issueCounters.set(teamKey, next);
      return next;
    },
    listeners: new Set(),
  };

  if (options.seed) {
    applySeed(store, options.seed);
  }
  recomputeTeamCounts(store);
  return store;
}

export function snapshot(store: LinearMockStore): LinearSnapshot {
  recomputeTeamCounts(store);
  return {
    users: Array.from(store.users.values()).map(clone),
    teams: Array.from(store.teams.values()).map(clone),
    states: Array.from(store.states.values()).map(clone),
    projects: Array.from(store.projects.values()).map(clone),
    cycles: Array.from(store.cycles.values()).map(clone),
    labels: Array.from(store.labels.values()).map(clone),
    issues: Array.from(store.issues.values()).map(clone),
    comments: Array.from(store.comments.values()).map(clone),
    currentUserId: store.currentUserId,
  };
}

export function applySnapshot(store: LinearMockStore, next: LinearSnapshot): void {
  store.users = new Map(next.users.map((user) => [user.id, clone(user)]));
  store.teams = new Map(next.teams.map((team) => [team.id, clone(team)]));
  store.states = new Map(next.states.map((state) => [state.id, clone(state)]));
  store.projects = new Map(next.projects.map((project) => [project.id, clone(project)]));
  store.cycles = new Map(next.cycles.map((cycle) => [cycle.id, clone(cycle)]));
  store.labels = new Map(next.labels.map((label) => [label.id, clone(label)]));
  store.issues = new Map(next.issues.map((issue) => [issue.id, clone(issue)]));
  store.comments = new Map(next.comments.map((comment) => [comment.id, clone(comment)]));
  store.currentUserId = next.currentUserId;
  recomputeTeamCounts(store);
  emit(store);
}

export function applySeed(store: LinearMockStore, seed: LinearSeed): void {
  applySnapshot(store, {
    users: seed.users ?? Array.from(store.users.values()),
    teams: seed.teams ?? [],
    states: seed.states ?? [],
    projects: seed.projects ?? [],
    cycles: seed.cycles ?? [],
    labels: seed.labels ?? [],
    issues: seed.issues ?? [],
    comments: seed.comments ?? [],
    currentUserId: seed.currentUserId ?? seed.users?.[0]?.id ?? store.currentUserId,
  });
}

export function emit(store: LinearMockStore): void {
  recomputeTeamCounts(store);
  for (const listener of store.listeners) listener();
}

export function recomputeTeamCounts(store: LinearMockStore): void {
  for (const team of store.teams.values()) {
    team.issueCount = Array.from(store.issues.values()).filter((issue) => issue.teamId === team.id && !issue.archivedAt).length;
  }
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
