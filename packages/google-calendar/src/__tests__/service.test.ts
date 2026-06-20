import { describe, expect, it } from "vitest";
import { createGoogleCalendarClient, createGoogleCalendarMock, demoSeed, handleGoogleCalendarApiRequest } from "../index";
import { GoogleCalendarMockError } from "../errors";

describe("GoogleCalendarMock service", () => {
  it("creates isolated seeded mock instances", () => {
    const first = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });
    const second = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    first.insertEvent("primary", {
      summary: "Only in first",
      start: { dateTime: "2026-06-01T18:00:00.000Z" },
      end: { dateTime: "2026-06-01T19:00:00.000Z" },
    });

    expect(first.listEvents({ calendarId: "primary" }).items).toHaveLength(2);
    expect(second.listEvents({ calendarId: "primary" }).items).toHaveLength(1);
  });

  it("supports calendar CRUD", () => {
    const mock = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    const calendar = mock.insertCalendar({ summary: "Hiring", timeZone: "America/New_York" });
    expect(calendar.kind).toBe("calendar#calendar");
    expect(calendar.summary).toBe("Hiring");

    const updated = mock.updateCalendar(calendar.id, { summary: "Recruiting" });
    expect(updated.summary).toBe("Recruiting");
    expect(mock.listCalendarList().items.map((item) => item.id)).toContain(calendar.id);

    mock.deleteCalendar(calendar.id);
    expect(() => mock.getCalendar(calendar.id)).toThrow(GoogleCalendarMockError);
  });

  it("supports event insert, list, patch, update, and delete", () => {
    const mock = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    const created = mock.insertEvent("primary", {
      summary: "Interview",
      location: "Room 2",
      start: { dateTime: "2026-06-03T17:00:00.000Z", timeZone: "America/Los_Angeles" },
      end: { dateTime: "2026-06-03T18:00:00.000Z", timeZone: "America/Los_Angeles" },
      attendees: [{ email: "candidate@example.com" }],
    });

    expect(created.id).toMatch(/^event_/);
    expect(created.creator.email).toBe("ada@example.com");
    expect(created.attendees?.[0].responseStatus).toBe("needsAction");

    const listed = mock.listEvents({
      calendarId: "primary",
      timeMin: "2026-06-03T00:00:00.000Z",
      timeMax: "2026-06-04T00:00:00.000Z",
      orderBy: "startTime",
    });
    expect(listed.items.map((event) => event.summary)).toEqual(["Interview"]);

    const patched = mock.patchEvent("primary", created.id, { summary: "Final interview" });
    expect(patched.summary).toBe("Final interview");
    expect(patched.sequence).toBe(1);

    const updated = mock.updateEvent("primary", created.id, {
      summary: "Final interview moved",
      start: { dateTime: "2026-06-04T17:00:00.000Z" },
      end: { dateTime: "2026-06-04T18:00:00.000Z" },
    });
    expect(updated.location).toBeUndefined();
    expect(updated.sequence).toBe(2);

    mock.deleteEvent("primary", created.id);
    expect(() => mock.getEvent("primary", created.id)).toThrow(GoogleCalendarMockError);
  });

  it("validates required event fields and date ranges", () => {
    const mock = createGoogleCalendarMock({ seed: demoSeed });

    expect(() => mock.insertEvent("primary", { summary: "No time" })).toThrow(GoogleCalendarMockError);
    expect(() =>
      mock.insertEvent("primary", {
        summary: "Bad time",
        start: { dateTime: "2026-06-01T20:00:00.000Z" },
        end: { dateTime: "2026-06-01T19:00:00.000Z" },
      }),
    ).toThrow("Event end must be after start");
  });

  it("computes freebusy from opaque non-cancelled events", () => {
    const mock = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });
    mock.insertEvent("primary", {
      summary: "Focus time",
      transparency: "transparent",
      start: { dateTime: "2026-06-01T18:00:00.000Z" },
      end: { dateTime: "2026-06-01T19:00:00.000Z" },
    });

    const freebusy = mock.queryFreeBusy({
      timeMin: "2026-06-01T00:00:00.000Z",
      timeMax: "2026-06-02T00:00:00.000Z",
      items: [{ id: "primary" }, { id: "missing" }],
    });

    expect(freebusy.calendars.primary.busy).toEqual([
      { start: "2026-06-01T16:00:00.000Z", end: "2026-06-01T17:00:00.000Z" },
    ]);
    expect(freebusy.calendars.missing.errors?.[0].reason).toBe("notFound");
  });
});

describe("Google Calendar client facade", () => {
  it("returns googleapis-like response wrappers", async () => {
    const mock = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });
    const client = createGoogleCalendarClient(mock);

    const list = await client.calendarList.list();
    expect(list.status).toBe(200);
    expect(list.data.kind).toBe("calendar#calendarList");

    const created = await client.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: "Client-created",
        start: { dateTime: "2026-06-05T18:00:00.000Z" },
        end: { dateTime: "2026-06-05T19:00:00.000Z" },
      },
    });
    expect(created.data.kind).toBe("calendar#event");

    const deleted = await client.events.delete({ calendarId: "primary", eventId: created.data.id });
    expect(deleted.status).toBe(204);
  });
});

describe("Google Calendar REST-style API adapter", () => {
  it("routes common Calendar API endpoints", () => {
    const mock = createGoogleCalendarMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    const created = handleGoogleCalendarApiRequest(mock, {
      method: "POST",
      path: "/calendar/v3/calendars/primary/events",
      body: {
        summary: "API-created",
        start: { dateTime: "2026-06-06T18:00:00.000Z" },
        end: { dateTime: "2026-06-06T19:00:00.000Z" },
      },
    });

    expect(created.status).toBe(200);
    expect((created.body as { summary: string }).summary).toBe("API-created");

    const listed = handleGoogleCalendarApiRequest(mock, {
      method: "GET",
      path: "/calendar/v3/calendars/primary/events",
      query: {
        timeMin: "2026-06-06T00:00:00.000Z",
        timeMax: "2026-06-07T00:00:00.000Z",
        orderBy: "startTime",
      },
    });

    expect(listed.status).toBe(200);
    expect((listed.body as { items: Array<{ summary?: string }> }).items[0].summary).toBe("API-created");
  });
});
