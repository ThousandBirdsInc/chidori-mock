import type { SlackChannel, SlackFile, SlackMessage, SlackSeed, SlackTeam, SlackUser } from "./types";

export const demoTeam: SlackTeam = {
  id: "TDEMO0001",
  name: "Chidori Demo",
  domain: "chidori-demo",
};

export const demoUsers: SlackUser[] = [
  {
    id: "UADA00001",
    team_id: demoTeam.id,
    name: "ada",
    real_name: "Ada Lovelace",
    is_admin: true,
    profile: { email: "ada@example.com", display_name: "Ada", real_name: "Ada Lovelace" },
  },
  {
    id: "UGRACE001",
    team_id: demoTeam.id,
    name: "grace",
    real_name: "Grace Hopper",
    profile: { email: "grace@example.com", display_name: "Grace", real_name: "Grace Hopper" },
  },
  {
    id: "UBOT00001",
    team_id: demoTeam.id,
    name: "workflowbot",
    real_name: "Workflow Bot",
    is_bot: true,
    profile: { display_name: "Workflow Bot", real_name: "Workflow Bot" },
  },
];

export const demoChannels: SlackChannel[] = [
  {
    id: "CGENERAL1",
    name: "general",
    is_channel: true,
    is_private: false,
    is_archived: false,
    is_member: true,
    created: 1780290000,
    creator: "UADA00001",
    topic: { value: "Company-wide announcements", creator: "UADA00001", last_set: 1780290000 },
    purpose: { value: "Shared workspace discussion", creator: "UADA00001", last_set: 1780290000 },
    num_members: 3,
    members: ["UADA00001", "UGRACE001", "UBOT00001"],
  },
  {
    id: "CPROJECT1",
    name: "project-launch",
    is_channel: true,
    is_private: false,
    is_archived: false,
    is_member: true,
    created: 1780290000,
    creator: "UADA00001",
    topic: { value: "Launch planning", creator: "UADA00001", last_set: 1780290000 },
    purpose: { value: "Coordinate launch work", creator: "UADA00001", last_set: 1780290000 },
    num_members: 2,
    members: ["UADA00001", "UGRACE001"],
  },
  {
    id: "DADA_GRACE",
    name: "ada-grace",
    is_channel: false,
    is_im: true,
    is_private: true,
    is_archived: false,
    is_member: true,
    created: 1780290000,
    creator: "UADA00001",
    topic: { value: "" },
    purpose: { value: "" },
    num_members: 2,
    members: ["UADA00001", "UGRACE001"],
  },
];

export const demoFiles: SlackFile[] = [
  {
    id: "FBRIEF001",
    created: 1780290100,
    timestamp: 1780290100,
    name: "launch-brief.txt",
    title: "Launch Brief",
    mimetype: "text/plain",
    filetype: "text",
    user: "UGRACE001",
    size: 72,
    content: "Launch brief fixture content",
    url_private: "https://chidori-demo.slack.com/files/UGRACE001/FBRIEF001/launch-brief.txt",
  },
];

export const demoMessages: SlackMessage[] = [
  {
    type: "message",
    channel: "CGENERAL1",
    user: "UBOT00001",
    username: "workflowbot",
    text: "Daily workspace sync is ready.",
    ts: "1780290050.000001",
    reactions: [{ name: "white_check_mark", users: ["UADA00001"], count: 1 }],
  },
  {
    type: "message",
    channel: "CPROJECT1",
    user: "UGRACE001",
    text: "Can someone review the launch brief before we send it to the customer?",
    ts: "1780290100.000001",
    files: [demoFiles[0]],
  },
  {
    type: "message",
    channel: "CPROJECT1",
    user: "UADA00001",
    text: "I can review it this afternoon.",
    ts: "1780290200.000001",
    thread_ts: "1780290100.000001",
    parent_user_id: "UGRACE001",
  },
  {
    type: "message",
    channel: "DADA_GRACE",
    user: "UGRACE001",
    text: "Thanks for handling the calendar invite.",
    ts: "1780290300.000001",
  },
];

export const demoSeed: SlackSeed = {
  team: demoTeam,
  users: demoUsers,
  channels: demoChannels,
  messages: demoMessages,
  files: demoFiles,
  currentUserId: "UADA00001",
};
