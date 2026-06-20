# Gmail Mock Package Design

## Purpose

The Gmail mock package provides a realistic in-memory mailbox for agents to safely rehearse email workflows before reading, drafting, sending, or mutating real mail.

## Initial Scope

Supported concepts:

- Users
- Labels
- Messages
- Threads
- Drafts
- Attachment metadata and optional in-memory data

Supported workflows:

- List, search, read, insert, send, modify, trash, untrash, and delete messages.
- List, get, modify, and trash threads.
- Create, update, send, and delete drafts.
- Create, update, and delete user labels.
- Inspect and mutate mailbox state through a React UI.

## Fidelity Priorities

- Gmail-like message payloads with headers, body data, labels, snippets, history IDs, and internal dates.
- Gmail-like labels including system labels such as `INBOX`, `SENT`, `DRAFT`, `TRASH`, `SPAM`, `UNREAD`, and `STARRED`.
- Thread grouping by `threadId`.
- Draft messages visible with the `DRAFT` label until sent.
- Send behavior that places messages in `SENT`.
- Archive behavior modeled as removing `INBOX`.
- Trash behavior modeled as adding `TRASH` and removing inbox/spam labels.
- Common Gmail search terms used by agents.

## Deferred Scope

- Full RFC 2822 parsing and MIME generation.
- OAuth and real Google account integration.
- Gmail history diff resources.
- Watch/push notifications.
- Batch APIs.
- Full search grammar parity.
- Import/upload/send-as/settings APIs.
