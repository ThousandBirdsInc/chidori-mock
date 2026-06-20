import type { SlackChannel, SlackFile, SlackMessage, SlackMockOptions, SlackSeed, SlackSnapshot, SlackTeam, SlackUser } from "./types";

export interface SlackMockStore {
  team: SlackTeam;
  users: Map<string, SlackUser>;
  channels: Map<string, SlackChannel>;
  messages: Map<string, SlackMessage>;
  files: Map<string, SlackFile>;
  currentUserId: string;
  now(): Date;
  nextId(prefix: string): string;
  nextTs(): string;
  listeners: Set<() => void>;
}

const defaultTeam: SlackTeam = {
  id: "T00000001",
  name: "Mock Workspace",
  domain: "mock-workspace",
};

const defaultUser: SlackUser = {
  id: "U00000001",
  team_id: defaultTeam.id,
  name: "agent",
  real_name: "Agent User",
  is_admin: true,
  profile: {
    email: "agent@example.com",
    display_name: "Agent",
    real_name: "Agent User",
  },
};

export function createStore(options: SlackMockOptions = {}): SlackMockStore {
  const fixedNow = options.now ? new Date(options.now) : undefined;
  const user = { ...defaultUser, ...options.currentUser, profile: { ...defaultUser.profile, ...options.currentUser?.profile } };
  const counters = new Map<string, number>();
  const store: SlackMockStore = {
    team: defaultTeam,
    users: new Map([[user.id, user]]),
    channels: new Map(),
    messages: new Map(),
    files: new Map(),
    currentUserId: user.id,
    now: () => new Date(fixedNow ?? new Date()),
    nextId: (prefix) => {
      const next = (counters.get(prefix) ?? 0) + 1;
      counters.set(prefix, next);
      return `${prefix}${next.toString().padStart(8, "0")}`;
    },
    nextTs: () => {
      const date = fixedNow ?? new Date();
      const next = (counters.get("ts") ?? 0) + 1;
      counters.set("ts", next);
      return `${Math.floor(date.getTime() / 1000)}.${next.toString().padStart(6, "0")}`;
    },
    listeners: new Set(),
  };

  if (options.seed) {
    applySeed(store, options.seed);
  }
  return store;
}

export function snapshot(store: SlackMockStore): SlackSnapshot {
  recomputeThreadsAndCounts(store);
  return {
    team: clone(store.team),
    users: Array.from(store.users.values()).map(clone),
    channels: Array.from(store.channels.values()).map(clone),
    messages: Array.from(store.messages.values()).map(clone),
    files: Array.from(store.files.values()).map(clone),
    currentUserId: store.currentUserId,
  };
}

export function applySnapshot(store: SlackMockStore, next: SlackSnapshot): void {
  store.team = clone(next.team);
  store.users = new Map(next.users.map((user) => [user.id, clone(user)]));
  store.channels = new Map(next.channels.map((channel) => [channel.id, clone(channel)]));
  store.messages = new Map(next.messages.map((message) => [message.ts, clone(message)]));
  store.files = new Map(next.files.map((file) => [file.id, clone(file)]));
  store.currentUserId = next.currentUserId;
  recomputeThreadsAndCounts(store);
  emit(store);
}

export function applySeed(store: SlackMockStore, seed: SlackSeed): void {
  applySnapshot(store, {
    team: seed.team ?? store.team,
    users: seed.users ?? Array.from(store.users.values()),
    channels: seed.channels ?? [],
    messages: seed.messages ?? [],
    files: seed.files ?? [],
    currentUserId: seed.currentUserId ?? seed.users?.[0]?.id ?? store.currentUserId,
  });
}

export function emit(store: SlackMockStore): void {
  recomputeThreadsAndCounts(store);
  for (const listener of store.listeners) listener();
}

export function recomputeThreadsAndCounts(store: SlackMockStore): void {
  for (const channel of store.channels.values()) {
    channel.num_members = channel.members.length;
  }
  const messages = Array.from(store.messages.values()).filter((message) => !message.deleted);
  for (const message of messages) {
    if (message.thread_ts && message.thread_ts !== message.ts) continue;
    const replies = messages.filter((candidate) => candidate.thread_ts === message.ts && candidate.ts !== message.ts);
    message.reply_count = replies.length || undefined;
    message.reply_users = replies.length ? Array.from(new Set(replies.map((reply) => reply.user))) : undefined;
    message.latest_reply = replies.length ? replies[replies.length - 1].ts : undefined;
  }
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
