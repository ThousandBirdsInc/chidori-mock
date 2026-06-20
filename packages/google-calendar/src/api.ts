import type { GoogleCalendarMock } from "./service";
import type { CalendarEvent, CalendarResource, FreeBusyRequest } from "./types";

export interface MockApiRequest {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

export interface MockApiResponse<T = unknown> {
  status: number;
  headers: Record<string, string>;
  body?: T;
}

export function handleGoogleCalendarApiRequest(mock: GoogleCalendarMock, request: MockApiRequest): MockApiResponse {
  const path = normalizePath(request.path);
  const query = request.query ?? {};

  if (request.method === "GET" && path === "/calendar/v3/users/me/calendarList") {
    return json(200, mock.listCalendarList());
  }

  const calendarListMatch = path.match(/^\/calendar\/v3\/users\/me\/calendarList\/([^/]+)$/);
  if (request.method === "GET" && calendarListMatch) {
    return json(200, mock.getCalendarListEntry(decodeURIComponent(calendarListMatch[1])));
  }

  if (request.method === "POST" && path === "/calendar/v3/calendars") {
    return json(200, mock.insertCalendar(request.body as Partial<CalendarResource>));
  }

  const calendarMatch = path.match(/^\/calendar\/v3\/calendars\/([^/]+)$/);
  if (calendarMatch) {
    const calendarId = decodeURIComponent(calendarMatch[1]);
    if (request.method === "GET") {
      return json(200, mock.getCalendar(calendarId));
    }
    if (request.method === "PUT" || request.method === "PATCH") {
      return json(200, mock.updateCalendar(calendarId, request.body as Partial<CalendarResource>));
    }
    if (request.method === "DELETE") {
      mock.deleteCalendar(calendarId);
      return { status: 204, headers: {} };
    }
  }

  const eventsMatch = path.match(/^\/calendar\/v3\/calendars\/([^/]+)\/events$/);
  if (eventsMatch) {
    const calendarId = decodeURIComponent(eventsMatch[1]);
    if (request.method === "GET") {
      return json(
        200,
        mock.listEvents({
          calendarId,
          timeMin: stringQuery(query.timeMin),
          timeMax: stringQuery(query.timeMax),
          q: stringQuery(query.q),
          showDeleted: booleanQuery(query.showDeleted),
          singleEvents: booleanQuery(query.singleEvents),
          orderBy: query.orderBy === "updated" ? "updated" : query.orderBy === "startTime" ? "startTime" : undefined,
          maxResults: numberQuery(query.maxResults),
        }),
      );
    }
    if (request.method === "POST") {
      return json(200, mock.insertEvent(calendarId, request.body as Partial<CalendarEvent>));
    }
  }

  const eventMatch = path.match(/^\/calendar\/v3\/calendars\/([^/]+)\/events\/([^/]+)$/);
  if (eventMatch) {
    const calendarId = decodeURIComponent(eventMatch[1]);
    const eventId = decodeURIComponent(eventMatch[2]);
    if (request.method === "GET") {
      return json(200, mock.getEvent(calendarId, eventId));
    }
    if (request.method === "PUT") {
      return json(200, mock.updateEvent(calendarId, eventId, request.body as Partial<CalendarEvent>));
    }
    if (request.method === "PATCH") {
      return json(200, mock.patchEvent(calendarId, eventId, request.body as Partial<CalendarEvent>));
    }
    if (request.method === "DELETE") {
      mock.deleteEvent(calendarId, eventId);
      return { status: 204, headers: {} };
    }
  }

  if (request.method === "POST" && path === "/calendar/v3/freeBusy") {
    return json(200, mock.queryFreeBusy(request.body as FreeBusyRequest));
  }

  return json(404, {
    error: {
      code: 404,
      message: `Unsupported mock endpoint: ${request.method} ${request.path}`,
      errors: [{ domain: "global", reason: "notFound", message: "Unsupported mock endpoint" }],
    },
  });
}

function normalizePath(path: string): string {
  const url = new URL(path, "https://mock.local");
  return url.pathname.replace(/\/+$/, "");
}

function json<T>(status: number, body: T): MockApiResponse<T> {
  return {
    status,
    headers: { "content-type": "application/json" },
    body,
  };
}

function stringQuery(value: string | number | boolean | undefined): string | undefined {
  return value === undefined ? undefined : String(value);
}

function booleanQuery(value: string | number | boolean | undefined): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }
  return value === true || value === "true";
}

function numberQuery(value: string | number | boolean | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
