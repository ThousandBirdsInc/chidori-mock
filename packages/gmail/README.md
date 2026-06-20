# @chidori-mock/gmail

In-memory Gmail mock for agent testing. The package provides:

- A deterministic in-memory mailbox service.
- A googleapis-like Gmail client facade.
- A REST-style Gmail API adapter.
- A React Gmail review UI.
- Seed data for inbox, sent mail, drafts, attachments, labels, and threads.

## Supported Surface

SDK-style methods:

- `users.getProfile`
- `users.labels.list/get/create/update/delete`
- `users.messages.list/get/insert/send/modify/trash/untrash/delete`
- `users.threads.list/get/modify/trash`
- `users.drafts.list/get/create/update/send/delete`

REST-style paths:

- `GET /gmail/v1/users/me/profile`
- `GET|POST /gmail/v1/users/me/labels`
- `GET|PUT|PATCH|DELETE /gmail/v1/users/me/labels/:id`
- `GET|POST /gmail/v1/users/me/messages`
- `POST /gmail/v1/users/me/messages/send`
- `GET|DELETE /gmail/v1/users/me/messages/:id`
- `POST /gmail/v1/users/me/messages/:id/modify`
- `POST /gmail/v1/users/me/messages/:id/trash`
- `POST /gmail/v1/users/me/messages/:id/untrash`
- `GET /gmail/v1/users/me/threads`
- `GET /gmail/v1/users/me/threads/:id`
- `POST /gmail/v1/users/me/threads/:id/modify`
- `POST /gmail/v1/users/me/threads/:id/trash`
- `GET|POST /gmail/v1/users/me/drafts`
- `GET|PUT|DELETE /gmail/v1/users/me/drafts/:id`
- `POST /gmail/v1/users/me/drafts/:id/send`

## Search Support

The first implementation supports common query terms:

- Plain text across headers, snippet, and body.
- `from:email`
- `to:email`
- `subject:text`
- `label:LABEL_ID`
- `is:unread`
- `is:read`
- `in:inbox`
- `in:sent`
- `in:trash`

## Review

Run verification:

```sh
npm run build
npm test
```

Start the React review app:

```sh
npm run dev:gmail
```

Then open `http://127.0.0.1:5175/`.

Manual review should confirm:

- Seeded inbox, sent messages, drafts, trash, labels, threads, and attachments render.
- Search filters visible messages.
- Reading unread mail clears `UNREAD`.
- Compose can save a draft or send a message.
- Drafts can be edited and sent.
- Archive removes `INBOX` from a thread.
- Trash moves a thread to `TRASH`.
- Reset restores deterministic seeded state.

## Fidelity Notes

The mock intentionally keeps all state in memory. It focuses on common Gmail workflows agents need to rehearse: reading, searching, drafting, sending, labeling, archiving, trashing, and reviewing threads. MIME parsing, OAuth, history diffs, watch notifications, batch requests, import/upload semantics, and exact Gmail search parity are deferred.
