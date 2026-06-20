export type HubAppId = "calendar" | "gmail" | "salesforce" | "slack" | "linear";

export interface HubAppMetadata {
  id: HubAppId;
  name: string;
  packageName: string;
  category: string;
  description: string;
  route: string;
  devCommand: string;
  standaloneUrl: string;
  capabilities: string[];
}

export const hubAppMetadata: HubAppMetadata[] = [
  {
    id: "calendar",
    name: "Google Calendar",
    packageName: "@chidori-mock/google-calendar",
    category: "Scheduling",
    description: "Calendar CRUD, event listing, free/busy, and a React calendar review app.",
    route: "#/calendar",
    devCommand: "npm run dev:google-calendar",
    standaloneUrl: "http://127.0.0.1:5173/",
    capabilities: ["Calendars", "Events", "Free/busy", "Week view"],
  },
  {
    id: "gmail",
    name: "Gmail",
    packageName: "@chidori-mock/gmail",
    category: "Email",
    description: "Labels, messages, threads, drafts, send, search, attachments, and mailbox UI.",
    route: "#/gmail",
    devCommand: "npm run dev:gmail",
    standaloneUrl: "http://127.0.0.1:5175/",
    capabilities: ["Inbox", "Threads", "Draft/send", "Search"],
  },
  {
    id: "salesforce",
    name: "Salesforce",
    packageName: "@chidori-mock/salesforce",
    category: "CRM",
    description: "Accounts, contacts, leads, opportunities, tasks, notes, SOQL, and sales console UI.",
    route: "#/salesforce",
    devCommand: "npm run dev:salesforce",
    standaloneUrl: "http://127.0.0.1:5174/",
    capabilities: ["CRM records", "Lead conversion", "SOQL", "Sales console"],
  },
  {
    id: "slack",
    name: "Slack",
    packageName: "@chidori-mock/slack",
    category: "Communication",
    description: "Users, channels, messages, threads, reactions, files, search, and workspace UI.",
    route: "#/slack",
    devCommand: "npm run dev:slack",
    standaloneUrl: "http://127.0.0.1:5176/",
    capabilities: ["Channels", "Threads", "Reactions", "Files"],
  },
  {
    id: "linear",
    name: "Linear",
    packageName: "@chidori-mock/linear",
    category: "Planning",
    description: "Teams, workflow states, issues, comments, projects, cycles, and board UI.",
    route: "#/linear",
    devCommand: "npm run dev:linear",
    standaloneUrl: "http://127.0.0.1:5177/",
    capabilities: ["Issues", "Workflow states", "Comments", "Board"],
  },
];

export function getHubAppMetadata(id: string | undefined): HubAppMetadata | undefined {
  return hubAppMetadata.find((app) => app.id === id);
}
