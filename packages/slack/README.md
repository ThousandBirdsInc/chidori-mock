# @chidori-mock/slack

In-memory Slack mock for agent testing. The package provides:

- A deterministic in-memory workspace service.
- A Slack Web API-like client facade.
- A REST-style `/api/...` adapter.
- A React Slack review UI.
- Seed data for users, channels, direct messages, threads, reactions, and files.

## Supported Surface

Client methods:

- `auth.test`
- `users.list`
- `users.info`
- `conversations.list`
- `conversations.info`
- `conversations.join`
- `conversations.history`
- `conversations.replies`
- `chat.postMessage`
- `chat.update`
- `chat.delete`
- `reactions.add`
- `reactions.remove`
- `files.upload`
- `search.messages`

REST-style paths:

- `POST|GET /api/auth.test`
- `POST|GET /api/users.list`
- `POST|GET /api/users.info`
- `POST|GET /api/conversations.list`
- `POST|GET /api/conversations.info`
- `POST|GET /api/conversations.join`
- `POST|GET /api/conversations.history`
- `POST|GET /api/conversations.replies`
- `POST /api/chat.postMessage`
- `POST /api/chat.update`
- `POST /api/chat.delete`
- `POST /api/reactions.add`
- `POST /api/reactions.remove`
- `POST /api/files.upload`
- `POST|GET /api/search.messages`

## Search Support

The first implementation supports common search terms:

- Plain text across message text, channel name, and user name.
- `in:channel`
- `from:user`
- `has:reaction`
- `has:file`

## Review

Run verification:

```sh
npm run build
npm test
```

Start the React review app:

```sh
npm run dev:slack
```

Then open `http://127.0.0.1:5176/`.

Manual review should confirm:

- Seeded users, channels, direct messages, messages, reactions, files, and threads render.
- Posting a channel message updates history.
- Posting a thread reply updates thread replies and reply counts.
- Reactions can be added.
- Messages can be deleted.
- Mock file upload creates file metadata and a channel message.
- Search filters the visible conversation.
- Reset restores deterministic seeded state.

## Fidelity Notes

The mock intentionally keeps all state in memory. It focuses on common Slack workflows agents need to rehearse: listing channels/users, reading history, posting/updating/deleting messages, replying in threads, adding reactions, uploading file metadata, and searching messages. OAuth, Events API, Socket Mode, app manifests, granular permissions, enterprise grid, workflow builder, block kit rendering, and full search grammar are deferred.
