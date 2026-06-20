# Chidori Mock Hub Design

## Purpose

The hub package provides a single home page for discovering and navigating between all virtual app packages in this repository.

## Scope

The hub should:

- List every implemented mock package.
- Link to each package view from a home page.
- Render each package's React review app inside the hub.
- Create isolated seeded in-memory service instances for each embedded app.
- Show package names, core capabilities, standalone dev commands, and standalone URLs.

## Included Packages

- Google Calendar
- Gmail
- Salesforce
- Slack
- Linear

## Deferred Scope

- Cross-app shared state.
- Cross-app scenario runner.
- Authentication or user switching across apps.
- Persisted workspace sessions.
- Visual screenshot gallery.
