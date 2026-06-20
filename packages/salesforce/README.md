# @chidori-mock/salesforce

In-memory Salesforce-style CRM mock for agent testing. The package provides:

- A deterministic in-memory CRM service.
- A JSforce-like SDK facade.
- A REST-style Salesforce API adapter.
- A React sales console for inspecting and editing mock state.
- Seed/reset utilities for repeatable tests.

## Supported Objects

- `Account`
- `Contact`
- `Lead`
- `Opportunity`
- `Task`
- `Note`

## Usage

```ts
import {
  createSalesforceClient,
  createSalesforceMock,
  demoSeed,
} from "@chidori-mock/salesforce";

const mock = createSalesforceMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: demoSeed,
});

const client = createSalesforceClient(mock);

const account = await client.sobject("Account").create({
  Name: "Example Corp",
  Industry: "Technology",
});

await client.sobject("Opportunity").create({
  Name: "Example Expansion",
  AccountId: account.id,
  StageName: "Prospecting",
  CloseDate: "2026-07-01",
});
```

## Supported Surface

SDK-style methods:

- `client.sobject(type).find()`
- `client.sobject(type).retrieve(id)`
- `client.sobject(type).create(record)`
- `client.sobject(type).update(id, record)`
- `client.sobject(type).destroy(id)`
- `client.query(soql)`
- `client.lead.convert(leadId, options)`

REST-style paths:

- `GET /services/data/v61.0/query?q=SELECT...`
- `GET /services/data/v61.0/sobjects/:type`
- `POST /services/data/v61.0/sobjects/:type`
- `GET /services/data/v61.0/sobjects/:type/:id`
- `PATCH /services/data/v61.0/sobjects/:type/:id`
- `DELETE /services/data/v61.0/sobjects/:type/:id`
- `POST /services/data/v61.0/lead/convert`

## SOQL Support

The first implementation supports a small deterministic SOQL subset:

```sql
SELECT Id, Name FROM Account WHERE Industry = 'Technology' ORDER BY Name LIMIT 10
```

Supported clauses:

- `SELECT field, field`
- `SELECT FIELDS(ALL)`
- `FROM Object`
- `WHERE field = 'value'`
- `ORDER BY field ASC|DESC`
- `LIMIT n`

## Review

Run verification:

```sh
npm run build
npm test
```

Start the React review app:

```sh
npm run dev:salesforce
```

Then open `http://127.0.0.1:5174/`.

Manual review should confirm:

- Seeded accounts, contacts, leads, opportunities, tasks, and notes render.
- UI-created and UI-updated records are visible through the service/client state.
- API/client-created records render in the UI.
- Lead conversion creates related account/contact/opportunity records.
- Delete hides records from normal list/query results.
- Reset restores deterministic seeded state.

## Fidelity Notes

The mock intentionally keeps state in memory only. It focuses on common CRM workflows agents need to rehearse: account/contact management, lead triage and conversion, opportunity updates, tasks, notes, and simple SOQL queries. Full Salesforce metadata, authentication, validation rules, triggers, sharing rules, bulk API, composite API, and Apex behavior are not implemented yet.
