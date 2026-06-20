import type {
  CalendarEvent,
  CalendarListEntry,
  GoogleCalendarMockOptions,
  GoogleCalendarMockStateSnapshot,
  IdGenerator,
  MockClock,
  MockUser,
} from "./types";

class FixedClock implements MockClock {
  constructor(private readonly value: Date) {}

  now(): Date {
    return new Date(this.value);
  }
}

class SystemClock implements MockClock {
  now(): Date {
    return new Date();
  }
}

export class IncrementingIdGenerator implements IdGenerator {
  private counters = new Map<string, number>();

  next(prefix: string): string {
    const nextValue = (this.counters.get(prefix) ?? 0) + 1;
    this.counters.set(prefix, nextValue);
    return `${prefix}_${nextValue.toString(36)}`;
  }
}

export interface GoogleCalendarMockStore {
  users: Map<string, MockUser>;
  calendars: Map<string, CalendarListEntry>;
  events: Map<string, Map<string, CalendarEvent>>;
  currentUserId: string;
  clock: MockClock;
  idGenerator: IdGenerator;
  listeners: Set<() => void>;
}

const defaultUser: MockUser = {
  id: "user_primary",
  email: "user@example.com",
  displayName: "Mock User",
  defaultCalendarId: "primary",
};

export function createStore(options: GoogleCalendarMockOptions = {}): GoogleCalendarMockStore {
  const clock = options.now ? new FixedClock(options.now instanceof Date ? options.now : new Date(options.now)) : new SystemClock();
  const user: MockUser = { ...defaultUser, ...options.currentUser };
  const primaryCalendar: CalendarListEntry = {
    kind: "calendar#calendarListEntry",
    etag: makeEtag("primary", clock.now().toISOString()),
    id: user.defaultCalendarId,
    summary: user.email,
    timeZone: "America/Los_Angeles",
    primary: true,
    selected: true,
    backgroundColor: "#1a73e8",
    foregroundColor: "#ffffff",
    accessRole: "owner",
  };

  const store: GoogleCalendarMockStore = {
    users: new Map([[user.id, user]]),
    calendars: new Map([[primaryCalendar.id, primaryCalendar]]),
    events: new Map([[primaryCalendar.id, new Map()]]),
    currentUserId: user.id,
    clock,
    idGenerator: options.idGenerator ?? new IncrementingIdGenerator(),
    listeners: new Set(),
  };

  if (options.seed) {
    applySnapshot(store, {
      users: options.seed.users ?? [user],
      calendars: options.seed.calendars ?? [primaryCalendar],
      events: options.seed.events ?? {},
      currentUserId: options.seed.currentUserId ?? user.id,
    });
  }

  return store;
}

export function makeEtag(...parts: string[]): string {
  return `"${parts.join(":").replaceAll('"', "")}"`;
}

export function snapshot(store: GoogleCalendarMockStore): GoogleCalendarMockStateSnapshot {
  return {
    users: Array.from(store.users.values()).map(clone),
    calendars: Array.from(store.calendars.values()).map(clone),
    events: Object.fromEntries(
      Array.from(store.events.entries()).map(([calendarId, events]) => [calendarId, Array.from(events.values()).map(clone)]),
    ),
    currentUserId: store.currentUserId,
  };
}

export function applySnapshot(store: GoogleCalendarMockStore, next: GoogleCalendarMockStateSnapshot): void {
  store.users = new Map(next.users.map((user) => [user.id, clone(user)]));
  store.calendars = new Map(next.calendars.map((calendar) => [calendar.id, clone(calendar)]));
  store.events = new Map();
  for (const calendar of next.calendars) {
    store.events.set(calendar.id, new Map());
  }
  for (const [calendarId, events] of Object.entries(next.events)) {
    store.events.set(calendarId, new Map(events.map((event) => [event.id, clone(event)])));
  }
  store.currentUserId = next.currentUserId;
  emit(store);
}

export function emit(store: GoogleCalendarMockStore): void {
  for (const listener of store.listeners) {
    listener();
  }
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}
