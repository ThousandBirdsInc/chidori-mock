import { badRequest, notFound } from "./errors";
import { applySnapshot, clone, createStore, emit, makeEtag, snapshot, type GoogleCalendarMockStore } from "./state";
import type {
  CalendarEvent,
  CalendarListEntry,
  CalendarResource,
  EventDateTime,
  EventsListParams,
  FreeBusyRequest,
  FreeBusyResponse,
  GoogleCalendarMockOptions,
  GoogleCalendarMockStateSnapshot,
  ListResponse,
  MockUser,
} from "./types";

export class GoogleCalendarMock {
  readonly store: GoogleCalendarMockStore;
  private readonly initialSnapshot: GoogleCalendarMockStateSnapshot;

  constructor(options: GoogleCalendarMockOptions = {}) {
    this.store = createStore(options);
    this.initialSnapshot = snapshot(this.store);
  }

  get currentUser(): MockUser {
    const user = this.store.users.get(this.store.currentUserId);
    if (!user) {
      throw notFound(`User not found: ${this.store.currentUserId}`);
    }
    return clone(user);
  }

  subscribe(listener: () => void): () => void {
    this.store.listeners.add(listener);
    return () => this.store.listeners.delete(listener);
  }

  snapshot(): GoogleCalendarMockStateSnapshot {
    return snapshot(this.store);
  }

  reset(seed?: GoogleCalendarMockStateSnapshot): void {
    applySnapshot(this.store, seed ?? this.initialSnapshot);
  }

  listCalendarList(): ListResponse<CalendarListEntry> {
    return {
      kind: "calendar#calendarList",
      etag: makeEtag("calendarList", this.store.clock.now().toISOString()),
      items: Array.from(this.store.calendars.values()).map(clone),
    };
  }

  getCalendarListEntry(calendarId: string): CalendarListEntry {
    return clone(this.requireCalendar(calendarId));
  }

  getCalendar(calendarId: string): CalendarResource {
    return calendarListEntryToCalendar(this.requireCalendar(calendarId));
  }

  insertCalendar(input: Partial<CalendarResource>): CalendarResource {
    if (!input.summary) {
      throw badRequest("Missing required field: summary");
    }
    const now = this.store.clock.now().toISOString();
    const id = input.id ?? this.store.idGenerator.next("calendar");
    if (this.store.calendars.has(id)) {
      throw badRequest(`Calendar already exists: ${id}`);
    }
    const calendar: CalendarListEntry = {
      kind: "calendar#calendarListEntry",
      etag: makeEtag(id, now),
      id,
      summary: input.summary,
      description: input.description,
      location: input.location,
      timeZone: input.timeZone ?? "UTC",
      selected: true,
      backgroundColor: "#0b8043",
      foregroundColor: "#ffffff",
      accessRole: "owner",
    };
    this.store.calendars.set(id, calendar);
    this.store.events.set(id, new Map());
    emit(this.store);
    return calendarListEntryToCalendar(calendar);
  }

  updateCalendar(calendarId: string, input: Partial<CalendarResource>): CalendarResource {
    const existing = this.requireCalendar(calendarId);
    if (input.summary === "") {
      throw badRequest("Invalid field: summary");
    }
    const next: CalendarListEntry = {
      ...existing,
      summary: input.summary ?? existing.summary,
      description: input.description,
      location: input.location,
      timeZone: input.timeZone ?? existing.timeZone,
      etag: makeEtag(calendarId, this.store.clock.now().toISOString()),
    };
    this.store.calendars.set(calendarId, next);
    emit(this.store);
    return calendarListEntryToCalendar(next);
  }

  deleteCalendar(calendarId: string): void {
    const existing = this.requireCalendar(calendarId);
    if (existing.primary) {
      throw badRequest("Cannot delete the primary calendar");
    }
    this.store.calendars.delete(calendarId);
    this.store.events.delete(calendarId);
    emit(this.store);
  }

  listEvents(params: EventsListParams): ListResponse<CalendarEvent> {
    const eventMap = this.requireEventMap(params.calendarId);
    const items = Array.from(eventMap.values())
      .filter((event) => params.showDeleted || event.status !== "cancelled")
      .filter((event) => matchesQuery(event, params.q))
      .filter((event) => matchesWindow(event, params.timeMin, params.timeMax))
      .sort((a, b) => {
        if (params.orderBy === "updated") {
          return a.updated.localeCompare(b.updated);
        }
        return eventStartMs(a) - eventStartMs(b);
      })
      .slice(0, params.maxResults ?? undefined)
      .map(clone);

    return {
      kind: "calendar#events",
      etag: makeEtag("events", params.calendarId, this.store.clock.now().toISOString()),
      items,
    };
  }

  getEvent(calendarId: string, eventId: string): CalendarEvent {
    return clone(this.requireEvent(calendarId, eventId));
  }

  insertEvent(calendarId: string, input: Partial<CalendarEvent>): CalendarEvent {
    const calendar = this.requireCalendar(calendarId);
    const eventTimes = validateEventTimes(input.start, input.end);
    const user = this.currentUser;
    const now = this.store.clock.now().toISOString();
    const id = input.id ?? this.store.idGenerator.next("event");
    const eventMap = this.requireEventMap(calendarId);
    if (eventMap.has(id)) {
      throw badRequest(`Event already exists: ${id}`);
    }
    const creator = input.creator ?? { email: user.email, displayName: user.displayName, self: true };
    const organizer = input.organizer ?? { email: calendar.id === user.defaultCalendarId ? user.email : calendar.summary, displayName: calendar.summary, self: calendar.id === user.defaultCalendarId };
    const event: CalendarEvent = {
      kind: "calendar#event",
      etag: makeEtag(id, now),
      id,
      status: input.status ?? "confirmed",
      htmlLink: input.htmlLink ?? `https://calendar.google.com/calendar/event?eid=${encodeURIComponent(id)}`,
      created: now,
      updated: now,
      summary: input.summary,
      description: input.description,
      location: input.location,
      colorId: input.colorId,
      creator,
      organizer,
      start: clone(eventTimes.start),
      end: clone(eventTimes.end),
      endTimeUnspecified: input.endTimeUnspecified,
      recurrence: input.recurrence ? [...input.recurrence] : undefined,
      recurringEventId: input.recurringEventId,
      originalStartTime: input.originalStartTime ? clone(input.originalStartTime) : undefined,
      attendees: input.attendees?.map((attendee) => ({ responseStatus: "needsAction", ...clone(attendee) })),
      transparency: input.transparency ?? "opaque",
      visibility: input.visibility ?? "default",
      iCalUID: input.iCalUID ?? `${id}@chidori-mock.local`,
      sequence: input.sequence ?? 0,
    };
    eventMap.set(id, event);
    emit(this.store);
    return clone(event);
  }

  updateEvent(calendarId: string, eventId: string, input: Partial<CalendarEvent>): CalendarEvent {
    const existing = this.requireEvent(calendarId, eventId);
    const eventTimes = validateEventTimes(input.start, input.end);
    const now = this.store.clock.now().toISOString();
    const next: CalendarEvent = {
      kind: "calendar#event",
      etag: makeEtag(eventId, now),
      id: eventId,
      status: input.status ?? "confirmed",
      htmlLink: existing.htmlLink,
      created: existing.created,
      updated: now,
      summary: input.summary,
      description: input.description,
      location: input.location,
      colorId: input.colorId,
      creator: existing.creator,
      organizer: existing.organizer,
      start: clone(eventTimes.start),
      end: clone(eventTimes.end),
      endTimeUnspecified: input.endTimeUnspecified,
      recurrence: input.recurrence ? [...input.recurrence] : undefined,
      recurringEventId: input.recurringEventId,
      originalStartTime: input.originalStartTime ? clone(input.originalStartTime) : undefined,
      attendees: input.attendees?.map(clone),
      transparency: input.transparency ?? "opaque",
      visibility: input.visibility ?? "default",
      iCalUID: existing.iCalUID,
      sequence: existing.sequence + 1,
    };
    this.requireEventMap(calendarId).set(eventId, next);
    emit(this.store);
    return clone(next);
  }

  patchEvent(calendarId: string, eventId: string, patch: Partial<CalendarEvent>): CalendarEvent {
    const existing = this.requireEvent(calendarId, eventId);
    const nextInput = deepMergeEvent(existing, patch);
    validateEventTimes(nextInput.start, nextInput.end);
    const now = this.store.clock.now().toISOString();
    const next: CalendarEvent = {
      ...nextInput,
      etag: makeEtag(eventId, now),
      updated: now,
      sequence: existing.sequence + 1,
    };
    this.requireEventMap(calendarId).set(eventId, next);
    emit(this.store);
    return clone(next);
  }

  deleteEvent(calendarId: string, eventId: string): void {
    this.requireEvent(calendarId, eventId);
    this.requireEventMap(calendarId).delete(eventId);
    emit(this.store);
  }

  queryFreeBusy(request: FreeBusyRequest): FreeBusyResponse {
    if (!request.timeMin || !request.timeMax) {
      throw badRequest("Missing required fields: timeMin and timeMax");
    }
    const timeMin = new Date(request.timeMin);
    const timeMax = new Date(request.timeMax);
    if (!Number.isFinite(timeMin.getTime()) || !Number.isFinite(timeMax.getTime()) || timeMin >= timeMax) {
      throw badRequest("Invalid freebusy time window");
    }

    const calendars: FreeBusyResponse["calendars"] = {};
    for (const item of request.items) {
      const eventMap = this.store.events.get(item.id);
      if (!eventMap || !this.store.calendars.has(item.id)) {
        calendars[item.id] = { busy: [], errors: [{ domain: "global", reason: "notFound" }] };
        continue;
      }
      calendars[item.id] = {
        busy: Array.from(eventMap.values())
          .filter((event) => event.status !== "cancelled")
          .filter((event) => event.transparency !== "transparent")
          .filter((event) => overlaps(event, request.timeMin, request.timeMax))
          .sort((a, b) => eventStartMs(a) - eventStartMs(b))
          .map((event) => ({ start: toInstant(event.start), end: toInstant(event.end) })),
      };
    }

    return {
      kind: "calendar#freeBusy",
      timeMin: request.timeMin,
      timeMax: request.timeMax,
      groups: {},
      calendars,
    };
  }

  private requireCalendar(calendarId: string): CalendarListEntry {
    const calendar = this.store.calendars.get(calendarId);
    if (!calendar) {
      throw notFound(`Calendar not found: ${calendarId}`);
    }
    return calendar;
  }

  private requireEventMap(calendarId: string): Map<string, CalendarEvent> {
    this.requireCalendar(calendarId);
    const eventMap = this.store.events.get(calendarId);
    if (!eventMap) {
      throw notFound(`Calendar events not found: ${calendarId}`);
    }
    return eventMap;
  }

  private requireEvent(calendarId: string, eventId: string): CalendarEvent {
    const event = this.requireEventMap(calendarId).get(eventId);
    if (!event) {
      throw notFound(`Event not found: ${eventId}`);
    }
    return event;
  }
}

function calendarListEntryToCalendar(entry: CalendarListEntry): CalendarResource {
  return {
    kind: "calendar#calendar",
    etag: entry.etag,
    id: entry.id,
    summary: entry.summary,
    description: entry.description,
    location: entry.location,
    timeZone: entry.timeZone,
  };
}

function validateEventTimes(start: EventDateTime | undefined, end: EventDateTime | undefined): { start: EventDateTime; end: EventDateTime } {
  if (!start || !end) {
    throw badRequest("Missing required fields: start and end");
  }
  const startMs = parseEventTime(start);
  const endMs = parseEventTime(end);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw badRequest("Invalid event start or end");
  }
  if (startMs >= endMs) {
    throw badRequest("Event end must be after start");
  }
  return { start, end };
}

function parseEventTime(value: EventDateTime): number {
  return new Date(toInstant(value)).getTime();
}

function toInstant(value: EventDateTime): string {
  if (value.dateTime) {
    return new Date(value.dateTime).toISOString();
  }
  if (value.date) {
    return new Date(`${value.date}T00:00:00.000Z`).toISOString();
  }
  throw badRequest("EventDateTime requires date or dateTime");
}

function eventStartMs(event: CalendarEvent): number {
  return parseEventTime(event.start);
}

function eventEndMs(event: CalendarEvent): number {
  return parseEventTime(event.end);
}

function overlaps(event: CalendarEvent, timeMin?: string, timeMax?: string): boolean {
  const min = timeMin ? new Date(timeMin).getTime() : Number.NEGATIVE_INFINITY;
  const max = timeMax ? new Date(timeMax).getTime() : Number.POSITIVE_INFINITY;
  return eventStartMs(event) < max && eventEndMs(event) > min;
}

function matchesWindow(event: CalendarEvent, timeMin?: string, timeMax?: string): boolean {
  if (!timeMin && !timeMax) {
    return true;
  }
  return overlaps(event, timeMin, timeMax);
}

function matchesQuery(event: CalendarEvent, query?: string): boolean {
  if (!query) {
    return true;
  }
  const target = [event.summary, event.description, event.location, event.attendees?.map((attendee) => attendee.email).join(" ")]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return target.includes(query.toLowerCase());
}

function deepMergeEvent(existing: CalendarEvent, patch: Partial<CalendarEvent>): CalendarEvent {
  return {
    ...existing,
    ...patch,
    start: patch.start ? { ...existing.start, ...patch.start } : existing.start,
    end: patch.end ? { ...existing.end, ...patch.end } : existing.end,
    creator: existing.creator,
    organizer: existing.organizer,
    id: existing.id,
    htmlLink: existing.htmlLink,
    created: existing.created,
    iCalUID: existing.iCalUID,
  };
}
