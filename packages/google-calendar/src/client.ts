import type { GoogleCalendarMock } from "./service";
import type {
  CalendarEvent,
  CalendarResource,
  EventsListParams,
  FreeBusyRequest,
  GoogleApiResponse,
} from "./types";

function response<T>(data: T, status = 200, statusText = "OK"): GoogleApiResponse<T> {
  return {
    data,
    status,
    statusText,
    headers: {},
  };
}

export function createGoogleCalendarClient(mock: GoogleCalendarMock) {
  return {
    calendarList: {
      list: async () => response(mock.listCalendarList()),
      get: async ({ calendarId }: { calendarId: string }) => response(mock.getCalendarListEntry(calendarId)),
    },
    calendars: {
      get: async ({ calendarId }: { calendarId: string }) => response(mock.getCalendar(calendarId)),
      insert: async ({ requestBody }: { requestBody: Partial<CalendarResource> }) => response(mock.insertCalendar(requestBody)),
      update: async ({ calendarId, requestBody }: { calendarId: string; requestBody: Partial<CalendarResource> }) =>
        response(mock.updateCalendar(calendarId, requestBody)),
      delete: async ({ calendarId }: { calendarId: string }) => {
        mock.deleteCalendar(calendarId);
        return response(undefined, 204, "No Content");
      },
    },
    events: {
      list: async (params: EventsListParams) => response(mock.listEvents(params)),
      get: async ({ calendarId, eventId }: { calendarId: string; eventId: string }) => response(mock.getEvent(calendarId, eventId)),
      insert: async ({ calendarId, requestBody }: { calendarId: string; requestBody: Partial<CalendarEvent> }) =>
        response(mock.insertEvent(calendarId, requestBody)),
      update: async ({ calendarId, eventId, requestBody }: { calendarId: string; eventId: string; requestBody: Partial<CalendarEvent> }) =>
        response(mock.updateEvent(calendarId, eventId, requestBody)),
      patch: async ({ calendarId, eventId, requestBody }: { calendarId: string; eventId: string; requestBody: Partial<CalendarEvent> }) =>
        response(mock.patchEvent(calendarId, eventId, requestBody)),
      delete: async ({ calendarId, eventId }: { calendarId: string; eventId: string }) => {
        mock.deleteEvent(calendarId, eventId);
        return response(undefined, 204, "No Content");
      },
    },
    freebusy: {
      query: async ({ requestBody }: { requestBody: FreeBusyRequest }) => response(mock.queryFreeBusy(requestBody)),
    },
  };
}
