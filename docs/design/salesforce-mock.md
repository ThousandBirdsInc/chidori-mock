# Salesforce Mock Package Design

## Purpose

The Salesforce mock package provides a realistic in-memory CRM workspace for agents to rehearse sales and support workflows before touching a real Salesforce org.

## Initial Scope

Supported objects:

- Accounts
- Contacts
- Leads
- Opportunities
- Tasks
- Notes

Supported workflows:

- Create, retrieve, update, soft-delete, and list CRM records.
- Query records with a small SOQL subset.
- Convert leads into account/contact/opportunity records.
- Inspect and edit state through a React sales console.
- Reset state to deterministic seed data.

## Fidelity Priorities

- Salesforce-style record IDs and `attributes` envelopes.
- Salesforce-style required field errors.
- Soft delete semantics for normal list/query behavior.
- Common object relationships through `AccountId`, `WhoId`, `WhatId`, and `ParentId`.
- JSforce-like SDK ergonomics for common agent code.
- REST-style endpoint adapter for direct API-style calls.

## Deferred Scope

- OAuth and real org authentication.
- Metadata and describe APIs.
- Field-level security and sharing rules.
- Validation rules, flows, triggers, and Apex.
- Bulk API, composite API, and tooling API.
- Full SOQL parser.
- Cases, campaigns, products, price books, quotes, contracts, and custom objects.
