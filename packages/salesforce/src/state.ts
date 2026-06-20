import type { SalesforceMockOptions, SalesforceObjectName, SalesforceRecordMap, SalesforceSeed, SalesforceSnapshot, SalesforceUser } from "./types";

export const objectNames: SalesforceObjectName[] = ["Account", "Contact", "Lead", "Opportunity", "Task", "Note"];

export interface SalesforceMockStore {
  users: Map<string, SalesforceUser>;
  currentUserId: string;
  records: { [K in SalesforceObjectName]: Map<string, SalesforceRecordMap[K]> };
  now(): Date;
  nextId(type: SalesforceObjectName): string;
  listeners: Set<() => void>;
}

const defaultUser: SalesforceUser = {
  Id: "005000000000001AAA",
  Username: "agent@example.com",
  Email: "agent@example.com",
  Name: "Agent User",
  TimeZoneSidKey: "America/Los_Angeles",
};

const keyPrefixes: Record<SalesforceObjectName, string> = {
  Account: "001",
  Contact: "003",
  Lead: "00Q",
  Opportunity: "006",
  Task: "00T",
  Note: "002",
};

export function createStore(options: SalesforceMockOptions = {}): SalesforceMockStore {
  const fixedNow = options.now ? new Date(options.now) : undefined;
  const user = { ...defaultUser, ...options.currentUser };
  const counters = new Map<SalesforceObjectName, number>();
  const store: SalesforceMockStore = {
    users: new Map([[user.Id, user]]),
    currentUserId: user.Id,
    records: emptyRecordMaps(),
    now: () => new Date(fixedNow ?? new Date()),
    nextId: (type) => {
      const next = (counters.get(type) ?? 0) + 1;
      counters.set(type, next);
      return `${keyPrefixes[type]}${next.toString().padStart(12, "0")}AAA`;
    },
    listeners: new Set(),
  };

  if (options.seed) {
    applySeed(store, options.seed);
  }

  return store;
}

export function emptyRecordMaps(): SalesforceMockStore["records"] {
  return {
    Account: new Map(),
    Contact: new Map(),
    Lead: new Map(),
    Opportunity: new Map(),
    Task: new Map(),
    Note: new Map(),
  };
}

export function recordUrl(type: SalesforceObjectName, id: string): string {
  return `/services/data/v61.0/sobjects/${type}/${id}`;
}

export function emit(store: SalesforceMockStore): void {
  for (const listener of store.listeners) {
    listener();
  }
}

export function snapshot(store: SalesforceMockStore): SalesforceSnapshot {
  return {
    users: Array.from(store.users.values()).map(clone),
    currentUserId: store.currentUserId,
    records: {
      Account: Array.from(store.records.Account.values()).map(clone),
      Contact: Array.from(store.records.Contact.values()).map(clone),
      Lead: Array.from(store.records.Lead.values()).map(clone),
      Opportunity: Array.from(store.records.Opportunity.values()).map(clone),
      Task: Array.from(store.records.Task.values()).map(clone),
      Note: Array.from(store.records.Note.values()).map(clone),
    },
  };
}

export function applySnapshot(store: SalesforceMockStore, next: SalesforceSnapshot): void {
  store.users = new Map(next.users.map((user) => [user.Id, clone(user)]));
  store.currentUserId = next.currentUserId;
  store.records = emptyRecordMaps();
  for (const type of objectNames) {
    const records = next.records[type] as SalesforceRecordMap[typeof type][];
    for (const record of records) {
      store.records[type].set(record.Id, clone(record as never));
    }
  }
  emit(store);
}

export function applySeed(store: SalesforceMockStore, seed: SalesforceSeed): void {
  const currentUserId = seed.currentUserId ?? seed.users?.[0]?.Id ?? store.currentUserId;
  applySnapshot(store, {
    users: seed.users ?? Array.from(store.users.values()),
    currentUserId,
    records: {
      Account: seed.records?.Account ?? [],
      Contact: seed.records?.Contact ?? [],
      Lead: seed.records?.Lead ?? [],
      Opportunity: seed.records?.Opportunity ?? [],
      Task: seed.records?.Task ?? [],
      Note: seed.records?.Note ?? [],
    },
  });
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
