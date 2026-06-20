# @chidori-mock/google-calendar

In-memory Google Calendar mock for agent testing. The package provides:

- A deterministic in-memory service.
- A googleapis-like SDK facade.
- A lightweight REST-style Calendar API adapter.
- A React UI for inspecting and editing mock calendar state.
- Seed/reset utilities for repeatable tests.

## Usage

```ts
import {
  createGoogleCalendarClient,
  createGoogleCalendarMock,
  demoSeed,
} from "@chidori-mock/google-calendar";

const mock = createGoogleCalendarMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: demoSeed,
});

const client = createGoogleCalendarClient(mock);

await client.events.insert({
  calendarId: "primary",
  requestBody: {
    summary: "Planning",
    start: { dateTime: "2026-06-01T16:00:00.000Z" },
    end: { dateTime: "2026-06-01T17:00:00.000Z" },
  },
});
```

## Supported Surface

SDK-style methods:

- `calendarList.list`
- `calendarList.get`
- `calendars.get`
- `calendars.insert`
- `calendars.update`
- `calendars.delete`
- `events.list`
- `events.get`
- `events.insert`
- `events.update`
- `events.patch`
- `events.delete`
- `freebusy.query`

REST-style paths:

- `GET /calendar/v3/users/me/calendarList`
- `GET /calendar/v3/users/me/calendarList/:calendarId`
- `POST /calendar/v3/calendars`
- `GET|PUT|PATCH|DELETE /calendar/v3/calendars/:calendarId`
- `GET|POST /calendar/v3/calendars/:calendarId/events`
- `GET|PUT|PATCH|DELETE /calendar/v3/calendars/:calendarId/events/:eventId`
- `POST /calendar/v3/freeBusy`

## Review

Run verification:

```sh
npm run build
npm test
```

Start the React review app:

```sh
npm run dev:google-calendar
```

Then open `http://127.0.0.1:5173/`.

Manual review should confirm:

- Seeded calendars and events render.
- UI-created events are visible through the service/client state.
- API/client-created events render in the UI.
- Event edit/delete changes affect event listing and free/busy output.
- Reset restores deterministic seeded state.

## Fidelity Notes

The mock intentionally keeps state in memory only. It currently focuses on common calendar, event, list, and free/busy workflows. Complex recurrence expansion, notifications, conference data, OAuth, incremental sync, push notifications, and quota simulation are not implemented yet.
