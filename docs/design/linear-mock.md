# Linear Mock Package Design

## Purpose

The Linear mock package provides a realistic in-memory issue tracker so agents can safely rehearse planning and task-management workflows before mutating a real Linear workspace.

## Initial Scope

Supported concepts:

- Users
- Teams
- Workflow states
- Projects
- Cycles
- Labels
- Issues
- Comments

Supported workflows:

- List teams, users, workflow states, projects, cycles, labels, issues, and comments.
- Create issues with team identifiers.
- Update issue title, description, priority, assignee, state, project, cycle, labels, and estimate.
- Archive issues.
- Add comments.
- Query through a small GraphQL-style adapter.
- Inspect and mutate state through a React UI.

## Fidelity Priorities

- Linear-style team issue identifiers such as `ENG-12`.
- Team-specific workflow states.
- Issue lifecycle timestamps for created, updated, completed, canceled, and archived states.
- Connection-like list responses with `nodes` and `pageInfo`.
- Common mutation names such as `issueCreate`, `issueUpdate`, and `commentCreate`.
- Deterministic seed/reset behavior.

## Deferred Scope

- Full Linear GraphQL schema parity.
- OAuth and real Linear authentication.
- Attachments and documents.
- Notifications and inbox.
- Views and custom filters.
- Roadmaps and initiatives.
- Integrations and webhooks.
