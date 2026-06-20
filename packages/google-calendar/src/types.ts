export type CalendarAccessRole = "none" | "freeBusyReader" | "reader" | "writer" | "owner";
export type EventStatus = "confirmed" | "tentative" | "cancelled";
export type Transparency = "opaque" | "transparent";
export type ResponseStatus = "needsAction" | "declined" | "tentative" | "accepted";

export interface MockUser {
  id: string;
  email: string;
  displayName: string;
  defaultCalendarId: string;
}

export interface CalendarBaseResource {
  etag: string;
  id: string;
  summary: string;
  description?: string;
  location?: string;
  timeZone: string;
}

export interface CalendarResource extends CalendarBaseResource {
  kind: "calendar#calendar";
}

export interface CalendarListEntry extends CalendarBaseResource {
  kind: "calendar#calendarListEntry";
  primary?: boolean;
  selected?: boolean;
  hidden?: boolean;
  backgroundColor?: string;
  foregroundColor?: string;
  accessRole: CalendarAccessRole;
}

export interface EventDateTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface EventPerson {
  id?: string;
  email: string;
  displayName?: string;
  self?: boolean;
}

export interface EventAttendee extends EventPerson {
  optional?: boolean;
  organizer?: boolean;
  responseStatus?: ResponseStatus;
}

export interface CalendarEvent {
  kind: "calendar#event";
  etag: string;
  id: string;
  status: EventStatus;
  htmlLink: string;
  created: string;
  updated: string;
  summary?: string;
  description?: string;
  location?: string;
  colorId?: string;
  creator: EventPerson;
  organizer: EventPerson;
  start: EventDateTime;
  end: EventDateTime;
  endTimeUnspecified?: boolean;
  recurrence?: string[];
  recurringEventId?: string;
  originalStartTime?: EventDateTime;
  attendees?: EventAttendee[];
  transparency?: Transparency;
  visibility?: "default" | "public" | "private" | "confidential";
  iCalUID: string;
  sequence: number;
}

export interface GoogleCalendarMockStateSnapshot {
  users: MockUser[];
  calendars: CalendarListEntry[];
  events: Record<string, CalendarEvent[]>;
  currentUserId: string;
}

export interface MockClock {
  now(): Date;
}

export interface IdGenerator {
  next(prefix: string): string;
}

export interface GoogleCalendarMockOptions {
  currentUser?: Partial<MockUser>;
  now?: string | Date;
  idGenerator?: IdGenerator;
  seed?: GoogleCalendarSeed;
}

export interface GoogleCalendarSeed {
  users?: MockUser[];
  calendars?: CalendarListEntry[];
  events?: Record<string, CalendarEvent[]>;
  currentUserId?: string;
}

export interface GoogleApiResponse<T> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
}

export interface ListResponse<T> {
  kind: string;
  etag: string;
  items: T[];
  nextPageToken?: string;
}

export interface EventsListParams {
  calendarId: string;
  timeMin?: string;
  timeMax?: string;
  q?: string;
  showDeleted?: boolean;
  singleEvents?: boolean;
  orderBy?: "startTime" | "updated";
  maxResults?: number;
}

export interface FreeBusyRequest {
  timeMin: string;
  timeMax: string;
  timeZone?: string;
  items: Array<{ id: string }>;
}

export interface FreeBusyResponse {
  kind: "calendar#freeBusy";
  timeMin: string;
  timeMax: string;
  calendars: Record<string, { busy: Array<{ start: string; end: string }>; errors?: Array<{ domain: string; reason: string }> }>;
  groups: Record<string, { calendars: string[]; errors?: Array<{ domain: string; reason: string }> }>;
}
