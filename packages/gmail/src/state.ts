import type { GmailDraft, GmailLabel, GmailMessage, GmailMockOptions, GmailSeed, GmailSnapshot, GmailUser, SystemLabelId } from "./types";

export interface GmailMockStore {
  users: Map<string, GmailUser>;
  currentUserId: string;
  labels: Map<string, GmailLabel>;
  messages: Map<string, GmailMessage>;
  drafts: Map<string, GmailDraft>;
  historyId: number;
  now(): Date;
  nextId(prefix: string): string;
  listeners: Set<() => void>;
}

const defaultUser: GmailUser = {
  id: "me",
  emailAddress: "user@example.com",
  displayName: "Mock User",
};

const systemLabels: Array<{ id: SystemLabelId; name: string }> = [
  { id: "INBOX", name: "Inbox" },
  { id: "SENT", name: "Sent" },
  { id: "DRAFT", name: "Drafts" },
  { id: "TRASH", name: "Trash" },
  { id: "SPAM", name: "Spam" },
  { id: "STARRED", name: "Starred" },
  { id: "UNREAD", name: "Unread" },
  { id: "IMPORTANT", name: "Important" },
  { id: "CATEGORY_PRIMARY", name: "Primary" },
];

export function createStore(options: GmailMockOptions = {}): GmailMockStore {
  const fixedNow = options.now ? new Date(options.now) : undefined;
  const user = { ...defaultUser, ...options.currentUser };
  const counters = new Map<string, number>();
  const store: GmailMockStore = {
    users: new Map([[user.id, user]]),
    currentUserId: user.id,
    labels: new Map(defaultLabels().map((label) => [label.id, label])),
    messages: new Map(),
    drafts: new Map(),
    historyId: 1,
    now: () => new Date(fixedNow ?? new Date()),
    nextId: (prefix) => {
      const next = (counters.get(prefix) ?? 0) + 1;
      counters.set(prefix, next);
      return `${prefix}_${next.toString(36)}`;
    },
    listeners: new Set(),
  };

  if (options.seed) {
    applySeed(store, options.seed);
  } else {
    recomputeLabelStats(store);
  }

  return store;
}

export function defaultLabels(): GmailLabel[] {
  return systemLabels.map((label) => ({
    id: label.id,
    name: label.name,
    type: "system",
    messageListVisibility: "show",
    labelListVisibility: "labelShow",
    messagesTotal: 0,
    messagesUnread: 0,
    threadsTotal: 0,
    threadsUnread: 0,
  }));
}

export function snapshot(store: GmailMockStore): GmailSnapshot {
  recomputeLabelStats(store);
  return {
    users: Array.from(store.users.values()).map(clone),
    currentUserId: store.currentUserId,
    labels: Array.from(store.labels.values()).map(clone),
    messages: Array.from(store.messages.values()).map(clone),
    drafts: Array.from(store.drafts.values()).map(clone),
    historyId: String(store.historyId),
  };
}

export function applySnapshot(store: GmailMockStore, next: GmailSnapshot): void {
  store.users = new Map(next.users.map((user) => [user.id, clone(user)]));
  store.currentUserId = next.currentUserId;
  store.labels = new Map(next.labels.map((label) => [label.id, clone(label)]));
  store.messages = new Map(next.messages.map((message) => [message.id, clone(message)]));
  store.drafts = new Map(next.drafts.map((draft) => [draft.id, clone(draft)]));
  store.historyId = Number(next.historyId);
  recomputeLabelStats(store);
  emit(store);
}

export function applySeed(store: GmailMockStore, seed: GmailSeed): void {
  applySnapshot(store, {
    users: seed.users ?? Array.from(store.users.values()),
    currentUserId: seed.currentUserId ?? seed.users?.[0]?.id ?? store.currentUserId,
    labels: seed.labels ?? defaultLabels(),
    messages: seed.messages ?? [],
    drafts: seed.drafts ?? [],
    historyId: "1",
  });
}

export function bumpHistory(store: GmailMockStore): string {
  store.historyId += 1;
  return String(store.historyId);
}

export function emit(store: GmailMockStore): void {
  recomputeLabelStats(store);
  for (const listener of store.listeners) {
    listener();
  }
}

export function recomputeLabelStats(store: GmailMockStore): void {
  for (const label of store.labels.values()) {
    label.messagesTotal = 0;
    label.messagesUnread = 0;
    label.threadsTotal = 0;
    label.threadsUnread = 0;
  }
  const threadIdsByLabel = new Map<string, Set<string>>();
  const unreadThreadIdsByLabel = new Map<string, Set<string>>();
  for (const message of store.messages.values()) {
    for (const labelId of message.labelIds) {
      const label = store.labels.get(labelId);
      if (!label) continue;
      label.messagesTotal += 1;
      if (message.labelIds.includes("UNREAD")) {
        label.messagesUnread += 1;
      }
      if (!threadIdsByLabel.has(labelId)) threadIdsByLabel.set(labelId, new Set());
      threadIdsByLabel.get(labelId)!.add(message.threadId);
      if (message.labelIds.includes("UNREAD")) {
        if (!unreadThreadIdsByLabel.has(labelId)) unreadThreadIdsByLabel.set(labelId, new Set());
        unreadThreadIdsByLabel.get(labelId)!.add(message.threadId);
      }
    }
  }
  for (const [labelId, threadIds] of threadIdsByLabel) {
    const label = store.labels.get(labelId);
    if (label) label.threadsTotal = threadIds.size;
  }
  for (const [labelId, threadIds] of unreadThreadIdsByLabel) {
    const label = store.labels.get(labelId);
    if (label) label.threadsUnread = threadIds.size;
  }
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
