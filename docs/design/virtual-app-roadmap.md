# Virtual App Support Roadmap

## Purpose

This document tracks candidate virtual apps and services for future TypeScript mock packages. Each package should provide an in-memory service model, realistic API or SDK surface, seed/reset utilities, and a minimal React UI for review and agent interaction.

The goal is to let agents safely rehearse workflows against realistic virtual services before applying side effects to real accounts.

## Prioritization Criteria

- Commonly used by agents in real workflows.
- High risk of real-world side effects if used directly.
- Valuable to test with deterministic in-memory state.
- Has a clear API, SDK, or browser workflow that can be modeled.
- Can be implemented usefully without full product parity.

## Priority 1

### Gmail

Core workflows:

- List, search, read, send, draft, archive, delete, and label messages.
- Threaded conversations.
- Attachments as in-memory blobs or metadata.
- Inbox, sent, drafts, trash, spam, and custom labels.
- Minimal React mail UI with mailbox list, thread view, composer, and search.

Why it matters:

Email agents frequently need to inspect, draft, and send messages. A virtual Gmail package prevents accidental real sends while preserving realistic workflow behavior.

### Google Drive

Core workflows:

- List, search, create, upload, download, update, move, delete, and share files.
- Folder hierarchy.
- File metadata and MIME types.
- Permissions with owner, writer, commenter, and reader roles.
- Minimal React file browser with preview/details panel.

Why it matters:

Drive is a common source and destination for agent-generated artifacts. Permission and folder behavior are important to validate before touching real data.

### Google Docs

Core workflows:

- Create, read, update, and export documents.
- Basic document structure: title, paragraphs, headings, lists, tables.
- Comments and suggestions as simplified structured data.
- Minimal React document editor/preview.

Why it matters:

Document generation and editing are common agent tasks. A mock should let agents verify content placement and document mutation behavior.

### Slack

Core workflows:

- List channels and users.
- Read, search, send, update, and delete messages.
- Threads, reactions, mentions, and attachments.
- Bot identity and user identity.
- Minimal React workspace UI with channel list, message pane, thread panel, and composer.

Why it matters:

Slack workflows often involve public communication. Virtual Slack enables safe testing of posting behavior, channel targeting, and thread handling.

## Priority 2

### GitHub

Core workflows:

- Repositories, issues, pull requests, comments, labels, milestones, and reviews.
- Branch and file metadata at a simplified level.
- Webhook-like event log.
- Minimal React repo UI with issues, PRs, files, and activity.

Why it matters:

Coding agents often need to coordinate through issues and PRs. A virtual GitHub can validate triage, commenting, and review workflows without external side effects.

### Linear

Core workflows:

- Teams, projects, cycles, issues, labels, comments, and statuses.
- Create, update, assign, prioritize, and transition issues.
- Minimal React issue tracker UI.

Why it matters:

Planning agents commonly interact with Linear-like task systems. State transitions and assignment behavior are easy to model in memory.

### Notion

Core workflows:

- Pages, databases, blocks, properties, comments, and search.
- Create/update pages and database rows.
- Minimal React workspace UI with page tree and block editor/preview.

Why it matters:

Notion is frequently used as a knowledge base and lightweight database. A virtual package helps test structured content updates.

### Google Sheets

Core workflows:

- Spreadsheets, sheets, cells, ranges, values, formulas as stored strings.
- Read/write ranges, append rows, clear ranges, batch updates.
- Minimal React spreadsheet grid.

Why it matters:

Sheets are often used for operational data. A mock helps validate range targeting and row insertion without corrupting real spreadsheets.

## Priority 3

### Microsoft Outlook Calendar

Core workflows:

- Calendar and event CRUD.
- Meeting attendees, free/busy, reminders, and cancellation.
- Minimal React calendar UI.

Why it matters:

Provides coverage for Microsoft 365 calendar workflows after Google Calendar is stable.

### Microsoft Outlook Mail

Core workflows:

- Mail folders, messages, drafts, send, search, move, delete, and attachments.
- Minimal React mail UI.

Why it matters:

Complements Gmail for Microsoft-heavy organizations.

### Jira

Core workflows:

- Projects, issues, statuses, assignees, comments, labels, sprints, and transitions.
- Minimal React board and issue detail UI.

Why it matters:

Useful for agents that manage software delivery workflows in Jira.

### Trello

Core workflows:

- Boards, lists, cards, labels, comments, checklists, due dates, and card movement.
- Minimal React board UI.

Why it matters:

Good lower-complexity project management mock with highly visual workflows.

### Dropbox

Core workflows:

- File/folder listing, upload, download, move, copy, delete, and shared links.
- Minimal React file browser.

Why it matters:

Provides another file-storage target with simpler semantics than Drive.

## Later Candidates

- Salesforce: leads, contacts, accounts, opportunities, tasks, notes.
- HubSpot: contacts, companies, deals, tickets, email activity.
- Zendesk: tickets, users, organizations, comments, status transitions.
- Stripe: customers, products, prices, subscriptions, invoices, payment intents in test-only virtual form.
- Shopify: products, orders, customers, inventory, fulfillment.
- Airtable: bases, tables, records, fields, views.
- Asana: projects, tasks, sections, comments, assignees.
- Monday.com: boards, groups, items, columns, updates.
- Discord: servers, channels, users, messages, threads, reactions.
- Teams: teams, channels, chats, messages, meetings.
- Zoom: meetings, registrants, recordings metadata.

## Cross-Package Capabilities

These should become shared infrastructure as more virtual apps are added:

- Common in-memory store patterns.
- Deterministic ID generation.
- Injectable clock.
- Seed/reset/import/export helpers.
- Event log for auditing agent actions.
- Scenario fixtures for realistic workflows.
- React review shell conventions.
- API error helpers with realistic status and error shapes.
- Optional REST adapter test harness.
- Package-level fidelity notes and supported-method matrix.

## Suggested Next Package

Gmail should be the next package after Google Calendar. It is high-impact, frequently used by agents, and has high side-effect risk because sending or modifying real email is difficult to undo.
