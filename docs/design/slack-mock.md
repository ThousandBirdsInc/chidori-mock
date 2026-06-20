# Slack Mock Package Design

## Purpose

The Slack mock package provides a realistic in-memory workspace for agents to safely rehearse communication workflows before posting, replying, reacting, uploading, or deleting content in a real Slack workspace.

## Initial Scope

Supported concepts:

- Team/workspace
- Users and bot users
- Public channels, private channels, direct messages, and multi-person messages
- Messages
- Threads
- Reactions
- File metadata and optional in-memory file content

Supported workflows:

- List users and channels.
- Read channel history and thread replies.
- Post, update, and delete messages.
- Reply in threads.
- Add and remove reactions.
- Upload file metadata and create a file message.
- Search messages.
- Inspect and mutate state through a React UI.

## Fidelity Priorities

- Slack-style IDs, timestamps, `ok` responses, and error strings.
- Slack Web API method names and response shapes for common methods.
- Thread behavior through `thread_ts`.
- Channel membership checks for posting.
- Soft-deleted messages hidden from normal history.
- Reactions with users and counts.
- File metadata associated with messages.

## Deferred Scope

- OAuth and real Slack auth.
- Events API, Socket Mode, and RTM.
- Full permission scopes and workspace policies.
- Block Kit layout rendering.
- Enterprise Grid.
- Workflow Builder.
- Full Slack search grammar.
