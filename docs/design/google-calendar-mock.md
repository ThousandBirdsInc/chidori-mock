# Google Calendar Mock Package Design

## Purpose

This repository will contain a series of TypeScript packages that provide fast, in-memory virtual versions of popular external services. Each package should mock the service API or SDK and include a minimal UI reproduction of the target product so agents can exercise workflows, inspect state, and verify behavior before applying side effects to real accounts.

The first package will target Google Calendar.

## Goals

- Provide the most realistic practical virtual Google Calendar surface for common agent workflows.
- Keep all service state in memory, with explicit reset and seed controls.
- Support both programmatic access and a small UI for state inspection and manual interaction.
- Make behavior deterministic and fast enough for local tests and agent simulations.
- Preserve the concepts and constraints agents commonly rely on when using the real service.
- Match real Google Calendar API shapes, response semantics, validation behavior, and UI workflows wherever doing so does not require persistent storage or real Google integration.

## Non-Goals

- Full Google Calendar API parity.
- Persistent storage, background sync, or real Google account integration.
- Pixel-perfect visual reproduction of Google Calendar.
- Complete recurrence, notification, conference, ACL, and quota behavior.
- OAuth implementation beyond lightweight mock auth context if needed by tests.

## Package Shape

The Google Calendar mock should eventually live as its own TypeScript package, likely under a workspace layout such as:

```text
packages/
  google-calendar/
    src/
      api/
      sdk/
      ui/
      state/
      test-utils/
    package.json
```

The package should expose:

- An in-memory service model.
- A Google Calendar-like API adapter.
- A small SDK/client facade for test code and agents.
- React UI components and a small standalone React app for inspection and interaction.
- Test utilities for seeding calendars/events and asserting state.

## Core Concepts

### Calendar

A calendar represents an event collection owned by or visible to a user.

Important fields:

- `id`
- `summary`
- `description`
- `timeZone`
- `primary`
- `backgroundColor`
- `foregroundColor`
- `accessRole`

Initial support should include primary calendars and additional user-created calendars. Shared calendar permissions can be simplified to `owner`, `writer`, `reader`, and `freeBusyReader`.

### Event

An event represents a scheduled item on a calendar.

Important fields:

- `id`
- `calendarId`
- `summary`
- `description`
- `location`
- `start`
- `end`
- `timeZone`
- `attendees`
- `organizer`
- `creator`
- `status`
- `htmlLink`
- `created`
- `updated`
- `recurrence`
- `recurringEventId`
- `originalStartTime`

Initial event support should focus on single events and simple recurring series. Complex recurrence expansion can be deferred until the basic event lifecycle is stable.

### User

The mock should model an authenticated user enough to make ownership, attendee, and organizer behavior meaningful.

Important fields:

- `id`
- `email`
- `displayName`
- `defaultCalendarId`

## In-Memory State Model

All state should be held in a process-local store. The store should be explicit and injectable so tests can create isolated service instances.

Suggested shape:

```ts
interface GoogleCalendarMockState {
  users: Map<string, MockUser>;
  calendars: Map<string, MockCalendar>;
  events: Map<string, Map<string, MockEvent>>;
  currentUserId: string;
  clock: MockClock;
}
```

State requirements:

- No database, file, or browser storage by default.
- Deterministic ID generation should be configurable.
- Clock should be injectable for stable tests.
- Reset should restore an empty or seeded state.
- Multiple isolated instances should be possible in one test process.

## API Surface

The mock should prioritize the most common Google Calendar API workflows.

### CalendarList

Support:

- `calendarList.list`
- `calendarList.get`

Possible later support:

- `calendarList.insert`
- `calendarList.update`
- `calendarList.delete`

### Calendars

Support:

- `calendars.get`
- `calendars.insert`
- `calendars.update`
- `calendars.delete`

### Events

Support:

- `events.list`
- `events.get`
- `events.insert`
- `events.update`
- `events.patch`
- `events.delete`

Important list behavior:

- Filter by `calendarId`.
- Filter by `timeMin` and `timeMax`.
- Support `singleEvents` for non-recurring events first.
- Sort by `startTime` when requested.
- Return stable pagination if needed, but initial implementation can return all matching events.

Important mutation behavior:

- Validate required start/end fields.
- Update `created` and `updated` timestamps.
- Preserve organizer/creator semantics.
- Treat `patch` as partial update and `update` as replacement with server-managed fields preserved.
- Delete should remove or mark cancelled according to the option chosen during implementation.

### FreeBusy

Support:

- `freebusy.query`

This is important for scheduling agents. Initial behavior should compute busy blocks from matching non-cancelled events over requested calendars and time windows.

## SDK Surface

The SDK should make tests and agents easy to write without requiring HTTP.

Possible exports:

```ts
createGoogleCalendarMock(options)
createGoogleCalendarClient(mock)
seedGoogleCalendarState(mock, seed)
resetGoogleCalendarMock(mock)
```

The client facade can mirror the shape of the official client enough for common code paths:

```ts
client.calendarList.list(...)
client.calendars.insert(...)
client.events.list(...)
client.events.insert(...)
client.freebusy.query(...)
```

An optional HTTP adapter can be added later if agents need to call REST endpoints directly.

## Minimal UI

The UI should be a compact, functional React reproduction focused on realistic inspection and common interactions. It does not need to be pixel-perfect, but it should preserve the information architecture and interaction patterns agents and users expect from Google Calendar.

Required views:

- Calendar sidebar with visible calendars.
- Main calendar view with day, week, and month modes.
- Event create/edit dialog.
- Event details popover.
- Basic attendee display.
- Current in-memory user indicator.

Required interactions:

- Create an event.
- Edit title, time, location, description, and attendees.
- Delete an event.
- Toggle calendar visibility.
- Navigate previous/next/today.
- Switch day/week/month views.

The UI should use the same in-memory state/service layer as the API and SDK. UI actions and API actions should produce identical state transitions.

Suggested React package shape:

```text
src/
  ui/
    GoogleCalendarMockApp.tsx
    components/
    hooks/
    styles/
```

The React layer should stay thin: components call the same service/client methods exposed to tests and agents rather than maintaining a separate calendar model.

## Behavior Fidelity Priorities

Priority 1:

- Realistic request and response object shapes for supported endpoints.
- Realistic validation errors for common invalid inputs.
- Calendar and event CRUD.
- Time window filtering.
- Free/busy calculation.
- Attendees as structured data.
- Deterministic state reset and seeding.

Priority 2:

- Simple recurring events.
- Event cancellation semantics.
- Basic calendar sharing roles.
- Import/export of seed fixtures.

Priority 3:

- Rich recurrence expansion.
- Reminders.
- Conference data.
- Incremental sync tokens.
- Push notifications.
- Quota and rate limit simulation.

## Testing Plan

Tests should verify behavior at the service boundary first, then confirm that the SDK, API adapter, and React UI all drive the same state transitions.

### Unit Tests

Unit tests should cover the in-memory state and domain service layer directly.

- Calendar creation, update, deletion.
- Event creation, update, patch, deletion.
- Event list filtering by time window.
- Free/busy output for overlapping events.
- Isolated mock instances do not share state.
- Seed/reset behavior is deterministic.
- Server-managed fields such as `id`, `created`, `updated`, `creator`, and `organizer`.
- Realistic validation errors for missing required fields, invalid date ranges, and unknown calendars.

### API and SDK Contract Tests

Contract tests should exercise the public client shape that agents are expected to call.

Recommended coverage:

- `calendarList.list` and `calendarList.get` response shape.
- `calendars.get`, `insert`, `update`, and `delete` response shape.
- `events.list`, `get`, `insert`, `update`, `patch`, and `delete` response shape.
- `freebusy.query` response shape.
- Error object structure for common failures.
- Compatibility with common `googleapis` usage patterns where supported.

Where practical, test fixtures should be named after real Google Calendar API examples so drift from the target behavior is easy to notice.

### UI Tests

UI tests should verify that the React UI is not a separate simulation from the service layer.

Recommended coverage:

- Render seeded calendars and events.
- Create an event through the UI and verify it appears through the SDK/API client.
- Edit an event through the UI and verify the service state changes.
- Delete an event through the UI and verify list/free-busy output changes.
- Toggle calendar visibility without deleting state.
- Navigate day/week/month views without mutating service state.

### Scenario Tests

Scenario tests should represent realistic agent workflows.

Initial scenarios:

- Find available time for a meeting across one or more calendars.
- Create a meeting with title, attendees, location, and description.
- Reschedule an existing meeting.
- Cancel an event and verify it no longer blocks free/busy time.
- List upcoming events for the current user.

These tests should be written in a way that can later run against either the mock or a controlled real-service fixture for comparison.

### Manual Review

Manual review should happen through the React app against seeded state.

Review checklist:

- Calendar sidebar resembles the important structure of Google Calendar.
- Week view is readable and event placement matches event times.
- Event create/edit/delete flows feel close enough to the real product for agent UI-use testing.
- API-created events appear in the UI without reload-specific assumptions.
- UI-created events appear through the SDK/API client.
- Reset and seed controls make the state deterministic between review sessions.

### Review Artifacts

Each implementation milestone should include:

- A short fixture describing seeded users, calendars, and events.
- Unit and contract test output.
- A UI screenshot or short screen recording of the seeded calendar.
- A list of known fidelity gaps versus real Google Calendar.
- A list of supported API methods and intentionally unsupported methods.

### Acceptance Criteria

The first milestone is reviewable when:

- Tests pass for calendar CRUD, event CRUD, event listing, and free/busy.
- A reviewer can start the React app, load seeded data, create/edit/delete an event, and observe matching state through the SDK/API client.
- Public behavior is documented well enough for an agent developer to know which Google Calendar workflows are safe to test against the mock.
- Known deviations from Google Calendar are documented rather than accidental.

## Open Design Questions

- Should delete remove events from state or mark them as `cancelled` by default?
- Should the first implementation expose an HTTP REST adapter or only an in-process SDK?
- How closely should the SDK mirror `googleapis` request/response wrappers?
- Should recurrence be included in the first milestone or deferred until CRUD/free-busy are stable?

## Initial Milestone

The first implementation milestone should deliver:

- Workspace/package scaffolding.
- In-memory state store with seed/reset support.
- Calendar CRUD.
- Event CRUD.
- Event list filtering by calendar and time window.
- Free/busy query.
- Minimal React UI with sidebar, week view, and event create/edit/delete.
- Unit tests for state transitions and API-compatible behavior.
