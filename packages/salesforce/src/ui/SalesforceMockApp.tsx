import { useEffect, useMemo, useState } from "react";
import { demoSeed } from "../seed";
import type { SalesforceMock } from "../service";
import type { SalesforceObjectName, SalesforceRecord } from "../types";
import "./styles.css";

export interface SalesforceMockAppProps {
  mock: SalesforceMock;
}

const tabs: SalesforceObjectName[] = ["Account", "Contact", "Lead", "Opportunity", "Task", "Note"];

const displayFields: Record<SalesforceObjectName, string[]> = {
  Account: ["Name", "Industry", "Phone", "Website"],
  Contact: ["Name", "Email", "Title", "AccountId"],
  Lead: ["Name", "Company", "Status", "Rating"],
  Opportunity: ["Name", "StageName", "Amount", "CloseDate"],
  Task: ["Subject", "Status", "Priority", "ActivityDate"],
  Note: ["Title", "ParentId", "Body"],
};

const editableFields: Record<SalesforceObjectName, string[]> = {
  Account: ["Name", "Industry", "Phone", "Website", "BillingCity", "BillingState", "Description"],
  Contact: ["FirstName", "LastName", "Email", "Phone", "Title", "AccountId"],
  Lead: ["FirstName", "LastName", "Company", "Email", "Phone", "Title", "Status", "Rating"],
  Opportunity: ["Name", "AccountId", "StageName", "Amount", "CloseDate", "NextStep"],
  Task: ["Subject", "Status", "Priority", "ActivityDate", "WhoId", "WhatId", "Description"],
  Note: ["Title", "ParentId", "Body"],
};

export function SalesforceMockApp({ mock }: SalesforceMockAppProps) {
  const [state, setState] = useState(() => mock.snapshot());
  useEffect(() => mock.subscribe(() => setState(mock.snapshot())), [mock]);
  const [activeType, setActiveType] = useState<SalesforceObjectName>("Account");
  const [selectedId, setSelectedId] = useState<string | null>(state.records.Account[0]?.Id ?? null);
  const [query, setQuery] = useState("SELECT Id, Name FROM Account ORDER BY Name");
  const [queryResult, setQueryResult] = useState<string>("");
  const [draft, setDraft] = useState<Record<string, string>>({});

  const records = state.records[activeType].filter((record) => !record.IsDeleted);
  const selected = records.find((record) => record.Id === selectedId) ?? records[0];

  const related = useMemo(() => {
    if (!selected) return [];
    return tabs.flatMap((type) =>
      state.records[type]
        .filter((record) => !record.IsDeleted)
        .filter((record) => Object.values(record).includes(selected.Id))
        .map((record) => ({ type, record })),
    );
  }, [selected, state.records]);

  function selectType(type: SalesforceObjectName) {
    setActiveType(type);
    setSelectedId(state.records[type].find((record) => !record.IsDeleted)?.Id ?? null);
    setDraft({});
  }

  function saveRecord() {
    const input = parseDraft(activeType, draft);
    if (selected?.Id && Object.keys(draft).length > 0) {
      mock.patch(activeType, selected.Id, input);
    } else {
      const created = mock.create(activeType, input);
      setSelectedId(created.id);
    }
    setDraft({});
  }

  function newRecord() {
    setSelectedId(null);
    setDraft(defaultDraft(activeType));
  }

  function runQuery() {
    try {
      setQueryResult(JSON.stringify(mock.query(query), null, 2));
    } catch (error) {
      setQueryResult(error instanceof Error ? error.message : String(error));
    }
  }

  function resetDemo() {
    mock.reset({
      users: demoSeed.users!,
      currentUserId: demoSeed.currentUserId!,
      records: {
        Account: demoSeed.records!.Account!,
        Contact: demoSeed.records!.Contact!,
        Lead: demoSeed.records!.Lead!,
        Opportunity: demoSeed.records!.Opportunity!,
        Task: demoSeed.records!.Task!,
        Note: demoSeed.records!.Note!,
      },
    });
    setActiveType("Account");
    setSelectedId(demoSeed.records!.Account![0].Id);
    setDraft({});
  }

  return (
    <div className="sf-shell">
      <aside className="sf-sidebar">
        <div className="sf-logo">Salesforce</div>
        <nav>
          {tabs.map((type) => (
            <button className={type === activeType ? "active" : ""} type="button" key={type} onClick={() => selectType(type)}>
              {type}
              <span>{state.records[type].filter((record) => !record.IsDeleted).length}</span>
            </button>
          ))}
        </nav>
        <section className="sf-user">
          <strong>{state.users.find((user) => user.Id === state.currentUserId)?.Name}</strong>
          <span>{state.users.find((user) => user.Id === state.currentUserId)?.Email}</span>
        </section>
        <button className="sf-secondary" type="button" onClick={resetDemo}>
          Reset demo seed
        </button>
      </aside>

      <main className="sf-main">
        <header className="sf-header">
          <div>
            <p>Sales Console</p>
            <h1>{activeType}s</h1>
          </div>
          <button className="sf-primary" type="button" onClick={newRecord}>
            New {activeType}
          </button>
        </header>

        <section className="sf-workspace">
          <div className="sf-list">
            {records.map((record) => (
              <button className={record.Id === selected?.Id ? "selected" : ""} type="button" key={record.Id} onClick={() => { setSelectedId(record.Id); setDraft({}); }}>
                <strong>{recordTitle(record)}</strong>
                <span>{displayFields[activeType].slice(1, 3).map((field) => formatValue(record, field)).filter(Boolean).join(" · ")}</span>
              </button>
            ))}
          </div>

          <section className="sf-detail">
            <div className="sf-detail-head">
              <div>
                <p>{selected ? selected.Id : "New record"}</p>
                <h2>{selected ? recordTitle(selected) : `New ${activeType}`}</h2>
              </div>
              {selected ? (
                <button className="sf-secondary" type="button" onClick={() => mock.delete(activeType, selected.Id)}>
                  Delete
                </button>
              ) : null}
            </div>

            <div className="sf-fields">
              {displayFields[activeType].map((field) => (
                <div className="sf-field" key={field}>
                  <span>{field}</span>
                  <strong>{selected ? formatValue(selected, field) || "-" : "-"}</strong>
                </div>
              ))}
            </div>

            <form className="sf-editor" onSubmit={(event) => { event.preventDefault(); saveRecord(); }}>
              <h3>{selected ? "Quick update" : "Create record"}</h3>
              <div className="sf-editor-grid">
                {editableFields[activeType].map((field) => (
                  <label key={field}>
                    {field}
                    <input
                      value={draft[field] ?? (selected ? String((selected as unknown as Record<string, unknown>)[field] ?? "") : "")}
                      onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                    />
                  </label>
                ))}
              </div>
              <div className="sf-actions">
                {selected && activeType === "Lead" && "IsConverted" in selected && !selected.IsConverted ? (
                  <button className="sf-secondary" type="button" onClick={() => mock.convertLead(selected.Id)}>
                    Convert Lead
                  </button>
                ) : null}
                <button className="sf-primary" type="submit">
                  Save
                </button>
              </div>
            </form>

            <section className="sf-related">
              <h3>Related records</h3>
              {related.length === 0 ? <p>No related records.</p> : null}
              {related.map(({ type, record }) => (
                <button type="button" key={`${type}:${record.Id}`} onClick={() => { setActiveType(type); setSelectedId(record.Id); setDraft({}); }}>
                  <span>{type}</span>
                  <strong>{recordTitle(record)}</strong>
                </button>
              ))}
            </section>
          </section>
        </section>

        <section className="sf-query">
          <div>
            <h2>SOQL Query</h2>
            <p>Supports simple SELECT, WHERE equals, ORDER BY, and LIMIT.</p>
          </div>
          <textarea value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="sf-secondary" type="button" onClick={runQuery}>
            Run Query
          </button>
          {queryResult ? <pre>{queryResult}</pre> : null}
        </section>
      </main>
    </div>
  );
}

function recordTitle(record: SalesforceRecord): string {
  if ("Name" in record && record.Name) return String(record.Name);
  if ("Subject" in record) return record.Subject;
  if ("Title" in record) return record.Title ?? record.Id;
  return record.Id;
}

function formatValue(record: SalesforceRecord, field: string): string {
  const value = (record as unknown as Record<string, unknown>)[field];
  if (typeof value === "number") {
    return value.toLocaleString();
  }
  return value === undefined || value === null ? "" : String(value);
}

function defaultDraft(type: SalesforceObjectName): Record<string, string> {
  if (type === "Account") return { Name: "New Account" };
  if (type === "Contact") return { LastName: "New Contact" };
  if (type === "Lead") return { LastName: "New Lead", Company: "New Company" };
  if (type === "Opportunity") return { Name: "New Opportunity", StageName: "Prospecting", CloseDate: "2026-07-01" };
  if (type === "Task") return { Subject: "New Task", Status: "Not Started", Priority: "Normal" };
  return { Title: "New Note", ParentId: "" };
}

function parseDraft(type: SalesforceObjectName, draft: Record<string, string>): Record<string, unknown> {
  const base: Record<string, unknown> = Object.fromEntries(Object.entries(draft).filter(([, value]) => value !== ""));
  if (type === "Opportunity" && typeof base.Amount === "string") {
    base.Amount = Number(base.Amount);
  }
  return base;
}
