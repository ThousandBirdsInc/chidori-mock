import { useEffect, useMemo, useState } from "react";
import type { CalendarEvent } from "../types";
import type { GoogleCalendarMock } from "../service";
import { demoSeed } from "../seed";
import "./styles.css";

export interface GoogleCalendarMockAppProps {
  mock: GoogleCalendarMock;
}

type ViewMode = "day" | "week" | "month";

interface DraftEvent {
  id?: string;
  calendarId: string;
  summary: string;
  start: string;
  end: string;
  location: string;
  description: string;
  attendees: string;
}

export function GoogleCalendarMockApp({ mock }: GoogleCalendarMockAppProps) {
  const [state, setState] = useState(() => mock.snapshot());
  useEffect(() => mock.subscribe(() => setState(mock.snapshot())), [mock]);
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [anchorDate, setAnchorDate] = useState(() => new Date("2026-06-01T12:00:00.000Z"));
  const [visibleCalendarIds, setVisibleCalendarIds] = useState(() => new Set(state.calendars.map((calendar) => calendar.id)));
  const [draft, setDraft] = useState<DraftEvent | null>(null);

  const days = useMemo(() => getVisibleDays(anchorDate, viewMode), [anchorDate, viewMode]);
  const events = useMemo(
    () =>
      state.calendars
        .filter((calendar) => visibleCalendarIds.has(calendar.id))
        .flatMap((calendar) => state.events[calendar.id]?.map((event) => ({ calendar, event })) ?? [])
        .filter(({ event }) => event.status !== "cancelled")
        .filter(({ event }) => days.some((day) => isSameUtcDay(new Date(event.start.dateTime ?? `${event.start.date}T00:00:00.000Z`), day)))
        .sort((a, b) => eventStart(a.event).getTime() - eventStart(b.event).getTime()),
    [days, state.calendars, state.events, visibleCalendarIds],
  );

  function openCreate(calendarId = state.calendars[0]?.id ?? "primary", date = days[0]) {
    const start = new Date(date);
    start.setUTCHours(16, 0, 0, 0);
    const end = new Date(start);
    end.setUTCHours(start.getUTCHours() + 1);
    setDraft({
      calendarId,
      summary: "",
      start: toInputDateTime(start),
      end: toInputDateTime(end),
      location: "",
      description: "",
      attendees: "",
    });
  }

  function openEdit(calendarId: string, event: CalendarEvent) {
    setDraft({
      id: event.id,
      calendarId,
      summary: event.summary ?? "",
      start: toInputDateTime(eventStart(event)),
      end: toInputDateTime(eventEnd(event)),
      location: event.location ?? "",
      description: event.description ?? "",
      attendees: event.attendees?.map((attendee) => attendee.email).join(", ") ?? "",
    });
  }

  function saveDraft() {
    if (!draft) {
      return;
    }
    const requestBody: Partial<CalendarEvent> = {
      summary: draft.summary || "(No title)",
      location: draft.location || undefined,
      description: draft.description || undefined,
      start: { dateTime: new Date(draft.start).toISOString(), timeZone: "America/Los_Angeles" },
      end: { dateTime: new Date(draft.end).toISOString(), timeZone: "America/Los_Angeles" },
      attendees: draft.attendees
        .split(",")
        .map((email) => email.trim())
        .filter(Boolean)
        .map((email) => ({ email, responseStatus: "needsAction" })),
    };
    if (draft.id) {
      mock.patchEvent(draft.calendarId, draft.id, requestBody);
    } else {
      mock.insertEvent(draft.calendarId, requestBody);
    }
    setDraft(null);
  }

  function deleteDraft() {
    if (draft?.id) {
      mock.deleteEvent(draft.calendarId, draft.id);
    }
    setDraft(null);
  }

  return (
    <div className="gcal-shell">
      <aside className="gcal-sidebar">
        <div className="gcal-brand">Calendar</div>
        <button className="gcal-primary-button" type="button" onClick={() => openCreate()}>
          Create
        </button>
        <section className="gcal-sidebar-section">
          <h2>My calendars</h2>
          {state.calendars.map((calendar) => (
            <label className="gcal-calendar-toggle" key={calendar.id}>
              <input
                type="checkbox"
                checked={visibleCalendarIds.has(calendar.id)}
                onChange={() => {
                  const next = new Set(visibleCalendarIds);
                  if (next.has(calendar.id)) {
                    next.delete(calendar.id);
                  } else {
                    next.add(calendar.id);
                  }
                  setVisibleCalendarIds(next);
                }}
              />
              <span className="gcal-swatch" style={{ background: calendar.backgroundColor ?? "#1a73e8" }} />
              <span>{calendar.summary}</span>
            </label>
          ))}
        </section>
        <section className="gcal-sidebar-section">
          <h2>Mock state</h2>
          <button type="button" onClick={() => mock.reset({ users: demoSeed.users!, calendars: demoSeed.calendars!, events: demoSeed.events!, currentUserId: demoSeed.currentUserId! })}>
            Reset demo seed
          </button>
          <div className="gcal-user">{state.users.find((user) => user.id === state.currentUserId)?.email}</div>
        </section>
      </aside>

      <main className="gcal-main">
        <header className="gcal-toolbar">
          <div className="gcal-nav">
            <button type="button" onClick={() => setAnchorDate(new Date("2026-06-01T12:00:00.000Z"))}>
              Today
            </button>
            <button type="button" aria-label="Previous" onClick={() => setAnchorDate(shiftDate(anchorDate, viewMode, -1))}>
              ‹
            </button>
            <button type="button" aria-label="Next" onClick={() => setAnchorDate(shiftDate(anchorDate, viewMode, 1))}>
              ›
            </button>
            <h1>{formatRange(days)}</h1>
          </div>
          <div className="gcal-segmented">
            {(["day", "week", "month"] as const).map((mode) => (
              <button className={mode === viewMode ? "active" : ""} type="button" key={mode} onClick={() => setViewMode(mode)}>
                {mode}
              </button>
            ))}
          </div>
        </header>

        <section className={`gcal-grid gcal-grid-${viewMode}`}>
          {days.map((day) => (
            <div className="gcal-day" key={day.toISOString()}>
              <button className="gcal-day-header" type="button" onClick={() => openCreate(undefined, day)}>
                <span>{day.toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" })}</span>
                <strong>{day.getUTCDate()}</strong>
              </button>
              <div className="gcal-events">
                {events
                  .filter(({ event }) => isSameUtcDay(eventStart(event), day))
                  .map(({ calendar, event }) => (
                    <button
                      className="gcal-event"
                      style={{ borderColor: calendar.backgroundColor ?? "#1a73e8" }}
                      type="button"
                      key={`${calendar.id}:${event.id}`}
                      onClick={() => openEdit(calendar.id, event)}
                    >
                      <span>{formatTime(eventStart(event))}</span>
                      <strong>{event.summary || "(No title)"}</strong>
                      {event.location ? <small>{event.location}</small> : null}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </section>
      </main>

      {draft ? (
        <div className="gcal-modal-backdrop">
          <form className="gcal-dialog" onSubmit={(event) => { event.preventDefault(); saveDraft(); }}>
            <input className="gcal-title-input" aria-label="Title" value={draft.summary} placeholder="Add title" onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
            <label>
              Calendar
              <select value={draft.calendarId} onChange={(event) => setDraft({ ...draft, calendarId: event.target.value })} disabled={Boolean(draft.id)}>
                {state.calendars.map((calendar) => (
                  <option key={calendar.id} value={calendar.id}>
                    {calendar.summary}
                  </option>
                ))}
              </select>
            </label>
            <div className="gcal-dialog-row">
              <label>
                Start
                <input type="datetime-local" value={draft.start} onChange={(event) => setDraft({ ...draft, start: event.target.value })} />
              </label>
              <label>
                End
                <input type="datetime-local" value={draft.end} onChange={(event) => setDraft({ ...draft, end: event.target.value })} />
              </label>
            </div>
            <label>
              Location
              <input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} />
            </label>
            <label>
              Attendees
              <input value={draft.attendees} placeholder="name@example.com, other@example.com" onChange={(event) => setDraft({ ...draft, attendees: event.target.value })} />
            </label>
            <label>
              Description
              <textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
            </label>
            <div className="gcal-dialog-actions">
              {draft.id ? (
                <button className="gcal-danger" type="button" onClick={deleteDraft}>
                  Delete
                </button>
              ) : null}
              <button type="button" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button className="gcal-primary-button" type="submit">
                Save
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function getVisibleDays(anchor: Date, mode: ViewMode): Date[] {
  if (mode === "day") {
    return [startOfUtcDay(anchor)];
  }
  const start = startOfUtcDay(anchor);
  if (mode === "week") {
    const day = start.getUTCDay();
    start.setUTCDate(start.getUTCDate() - day);
    return Array.from({ length: 7 }, (_, index) => {
      const next = new Date(start);
      next.setUTCDate(start.getUTCDate() + index);
      return next;
    });
  }
  start.setUTCDate(1);
  return Array.from({ length: 35 }, (_, index) => {
    const next = new Date(start);
    next.setUTCDate(start.getUTCDate() + index);
    return next;
  });
}

function shiftDate(date: Date, mode: ViewMode, direction: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + direction * (mode === "day" ? 1 : mode === "week" ? 7 : 30));
  return next;
}

function startOfUtcDay(date: Date): Date {
  const next = new Date(date);
  next.setUTCHours(0, 0, 0, 0);
  return next;
}

function eventStart(event: CalendarEvent): Date {
  return new Date(event.start.dateTime ?? `${event.start.date}T00:00:00.000Z`);
}

function eventEnd(event: CalendarEvent): Date {
  return new Date(event.end.dateTime ?? `${event.end.date}T00:00:00.000Z`);
}

function isSameUtcDay(a: Date, b: Date): boolean {
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth() && a.getUTCDate() === b.getUTCDate();
}

function toInputDateTime(date: Date): string {
  return date.toISOString().slice(0, 16);
}

function formatRange(days: Date[]): string {
  if (days.length === 1) {
    return days[0].toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  return `${days[0].toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" })} - ${days[days.length - 1].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
}
