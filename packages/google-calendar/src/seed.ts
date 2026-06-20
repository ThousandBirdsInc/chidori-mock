import type { GoogleCalendarMock } from "./service";
import type { CalendarEvent, CalendarListEntry, GoogleCalendarSeed, MockUser } from "./types";

export const demoUser: MockUser = {
  id: "user_ada",
  email: "ada@example.com",
  displayName: "Ada Lovelace",
  defaultCalendarId: "primary",
};

export const demoCalendars: CalendarListEntry[] = [
  {
    kind: "calendar#calendarListEntry",
    etag: "\"primary:seed\"",
    id: "primary",
    summary: "ada@example.com",
    timeZone: "America/Los_Angeles",
    primary: true,
    selected: true,
    backgroundColor: "#1a73e8",
    foregroundColor: "#ffffff",
    accessRole: "owner",
  },
  {
    kind: "calendar#calendarListEntry",
    etag: "\"team:seed\"",
    id: "team",
    summary: "Team Calendar",
    description: "Shared team events",
    timeZone: "America/Los_Angeles",
    selected: true,
    backgroundColor: "#0b8043",
    foregroundColor: "#ffffff",
    accessRole: "writer",
  },
];

export const demoEvents: Record<string, CalendarEvent[]> = {
  primary: [
    {
      kind: "calendar#event",
      etag: "\"event_planning:seed\"",
      id: "event_planning",
      status: "confirmed",
      htmlLink: "https://calendar.google.com/calendar/event?eid=event_planning",
      created: "2026-06-01T15:00:00.000Z",
      updated: "2026-06-01T15:00:00.000Z",
      summary: "Product planning",
      description: "Draft launch plan",
      location: "Conference Room A",
      creator: { email: "ada@example.com", displayName: "Ada Lovelace", self: true },
      organizer: { email: "ada@example.com", displayName: "Ada Lovelace", self: true },
      start: { dateTime: "2026-06-01T16:00:00.000Z", timeZone: "America/Los_Angeles" },
      end: { dateTime: "2026-06-01T17:00:00.000Z", timeZone: "America/Los_Angeles" },
      attendees: [{ email: "grace@example.com", displayName: "Grace Hopper", responseStatus: "accepted" }],
      transparency: "opaque",
      visibility: "default",
      iCalUID: "event_planning@chidori-mock.local",
      sequence: 0,
    },
  ],
  team: [
    {
      kind: "calendar#event",
      etag: "\"event_standup:seed\"",
      id: "event_standup",
      status: "confirmed",
      htmlLink: "https://calendar.google.com/calendar/event?eid=event_standup",
      created: "2026-06-01T15:00:00.000Z",
      updated: "2026-06-01T15:00:00.000Z",
      summary: "Team standup",
      creator: { email: "ada@example.com", displayName: "Ada Lovelace", self: true },
      organizer: { email: "team@example.com", displayName: "Team Calendar" },
      start: { dateTime: "2026-06-02T16:30:00.000Z", timeZone: "America/Los_Angeles" },
      end: { dateTime: "2026-06-02T17:00:00.000Z", timeZone: "America/Los_Angeles" },
      transparency: "opaque",
      visibility: "default",
      iCalUID: "event_standup@chidori-mock.local",
      sequence: 0,
    },
  ],
};

export const demoSeed: GoogleCalendarSeed = {
  users: [demoUser],
  calendars: demoCalendars,
  events: demoEvents,
  currentUserId: demoUser.id,
};

export function seedGoogleCalendarState(mock: GoogleCalendarMock, seed: GoogleCalendarSeed = demoSeed): void {
  mock.reset({
    users: seed.users ?? [],
    calendars: seed.calendars ?? [],
    events: seed.events ?? {},
    currentUserId: seed.currentUserId ?? seed.users?.[0]?.id ?? "user_ada",
  });
}

export function resetGoogleCalendarMock(mock: GoogleCalendarMock): void {
  mock.reset();
}
