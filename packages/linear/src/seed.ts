import type { LinearComment, LinearCycle, LinearIssue, LinearLabel, LinearProject, LinearSeed, LinearTeam, LinearUser, LinearWorkflowState } from "./types";

export const demoUsers: LinearUser[] = [
  {
    id: "usr_ada",
    name: "ada",
    displayName: "Ada Lovelace",
    email: "ada@example.com",
    active: true,
  },
  {
    id: "usr_grace",
    name: "grace",
    displayName: "Grace Hopper",
    email: "grace@example.com",
    active: true,
  },
];

export const demoTeams: LinearTeam[] = [
  {
    id: "team_eng",
    key: "ENG",
    name: "Engineering",
    description: "Product engineering work",
    issueCount: 0,
  },
  {
    id: "team_ops",
    key: "OPS",
    name: "Operations",
    description: "Launch operations and follow-up",
    issueCount: 0,
  },
];

export const demoStates: LinearWorkflowState[] = [
  { id: "state_eng_backlog", teamId: "team_eng", name: "Backlog", type: "backlog", position: 0, color: "#bec2c8" },
  { id: "state_eng_todo", teamId: "team_eng", name: "Todo", type: "unstarted", position: 1, color: "#6e7bff" },
  { id: "state_eng_progress", teamId: "team_eng", name: "In Progress", type: "started", position: 2, color: "#f2c94c" },
  { id: "state_eng_done", teamId: "team_eng", name: "Done", type: "completed", position: 3, color: "#27ae60" },
  { id: "state_ops_todo", teamId: "team_ops", name: "Todo", type: "unstarted", position: 1, color: "#6e7bff" },
  { id: "state_ops_progress", teamId: "team_ops", name: "In Progress", type: "started", position: 2, color: "#f2c94c" },
  { id: "state_ops_done", teamId: "team_ops", name: "Done", type: "completed", position: 3, color: "#27ae60" },
];

export const demoProjects: LinearProject[] = [
  {
    id: "proj_launch",
    teamIds: ["team_eng", "team_ops"],
    name: "Customer Launch",
    description: "Coordinate the customer launch workflow",
    state: "started",
    leadId: "usr_ada",
    targetDate: "2026-07-01",
    createdAt: "2026-06-01T15:00:00.000Z",
    updatedAt: "2026-06-01T15:00:00.000Z",
  },
];

export const demoCycles: LinearCycle[] = [
  {
    id: "cycle_eng_23",
    teamId: "team_eng",
    name: "Cycle 23",
    number: 23,
    startsAt: "2026-06-01",
    endsAt: "2026-06-14",
  },
];

export const demoLabels: LinearLabel[] = [
  { id: "label_bug", teamId: "team_eng", name: "Bug", color: "#eb5757" },
  { id: "label_agent", name: "Agent Task", color: "#5e6ad2" },
  { id: "label_launch", name: "Launch", color: "#0f9d58" },
];

export const demoIssues: LinearIssue[] = [
  {
    id: "iss_eng_1",
    identifier: "ENG-1",
    number: 1,
    teamId: "team_eng",
    title: "Build launch checklist generator",
    description: "Generate a checklist from customer launch inputs.",
    priority: 2,
    estimate: 3,
    stateId: "state_eng_progress",
    assigneeId: "usr_ada",
    creatorId: "usr_ada",
    projectId: "proj_launch",
    cycleId: "cycle_eng_23",
    labelIds: ["label_agent", "label_launch"],
    createdAt: "2026-06-01T15:00:00.000Z",
    updatedAt: "2026-06-01T15:00:00.000Z",
  },
  {
    id: "iss_eng_2",
    identifier: "ENG-2",
    number: 2,
    teamId: "team_eng",
    title: "Fix calendar invite timezone copy",
    description: "Review generated invite copy for timezone clarity.",
    priority: 3,
    estimate: 1,
    stateId: "state_eng_todo",
    assigneeId: "usr_grace",
    creatorId: "usr_ada",
    projectId: "proj_launch",
    cycleId: "cycle_eng_23",
    labelIds: ["label_bug", "label_launch"],
    createdAt: "2026-06-01T15:10:00.000Z",
    updatedAt: "2026-06-01T15:10:00.000Z",
  },
  {
    id: "iss_ops_1",
    identifier: "OPS-1",
    number: 1,
    teamId: "team_ops",
    title: "Confirm launch owner list",
    description: "Validate owners before sending customer-facing update.",
    priority: 2,
    stateId: "state_ops_todo",
    assigneeId: "usr_grace",
    creatorId: "usr_ada",
    projectId: "proj_launch",
    labelIds: ["label_launch"],
    createdAt: "2026-06-01T15:20:00.000Z",
    updatedAt: "2026-06-01T15:20:00.000Z",
  },
];

export const demoComments: LinearComment[] = [
  {
    id: "com_eng_1",
    issueId: "iss_eng_1",
    userId: "usr_grace",
    body: "Please include sales handoff tasks in the generated checklist.",
    createdAt: "2026-06-01T15:30:00.000Z",
    updatedAt: "2026-06-01T15:30:00.000Z",
  },
];

export const demoSeed: LinearSeed = {
  users: demoUsers,
  teams: demoTeams,
  states: demoStates,
  projects: demoProjects,
  cycles: demoCycles,
  labels: demoLabels,
  issues: demoIssues,
  comments: demoComments,
  currentUserId: "usr_ada",
};
