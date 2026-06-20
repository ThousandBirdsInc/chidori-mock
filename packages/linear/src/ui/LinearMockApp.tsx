import { useEffect, useMemo, useState } from "react";
import { demoSeed } from "../seed";
import type { LinearMock } from "../service";
import type { LinearIssue, LinearPriority } from "../types";
import "./styles.css";

export interface LinearMockAppProps {
  mock: LinearMock;
}

export function LinearMockApp({ mock }: LinearMockAppProps) {
  const [state, setState] = useState(() => mock.snapshot());
  useEffect(() => mock.subscribe(() => setState(mock.snapshot())), [mock]);
  const [teamId, setTeamId] = useState(state.teams[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(state.issues[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");
  const [comment, setComment] = useState("");

  const team = state.teams.find((item) => item.id === teamId);
  const states = state.states.filter((item) => item.teamId === teamId).sort((a, b) => a.position - b.position);
  const issues = useMemo(
    () =>
      state.issues
        .filter((issue) => !issue.archivedAt)
        .filter((issue) => issue.teamId === teamId)
        .filter((issue) => !query || `${issue.identifier} ${issue.title} ${issue.description ?? ""}`.toLowerCase().includes(query.toLowerCase())),
    [query, state.issues, teamId],
  );
  const selected = state.issues.find((issue) => issue.id === selectedId) ?? issues[0];
  const selectedComments = selected ? state.comments.filter((item) => item.issueId === selected.id) : [];

  function createIssue() {
    if (!newTitle.trim() || !team) return;
    const created = mock.createIssue({ teamId: team.id, title: newTitle.trim(), priority: 2 });
    setSelectedId(created.issue.id);
    setNewTitle("");
  }

  function resetDemo() {
    mock.reset({
      users: demoSeed.users!,
      teams: demoSeed.teams!,
      states: demoSeed.states!,
      projects: demoSeed.projects!,
      cycles: demoSeed.cycles!,
      labels: demoSeed.labels!,
      issues: demoSeed.issues!,
      comments: demoSeed.comments!,
      currentUserId: demoSeed.currentUserId!,
    });
    setTeamId(demoSeed.teams![0].id);
    setSelectedId(demoSeed.issues![0].id);
  }

  return (
    <div className="linear-shell">
      <aside className="linear-sidebar">
        <div className="linear-brand">Linear</div>
        <section>
          <h2>Teams</h2>
          {state.teams.map((item) => (
            <button className={item.id === teamId ? "active" : ""} type="button" key={item.id} onClick={() => { setTeamId(item.id); setSelectedId(""); }}>
              <span>{item.key}</span>
              <strong>{item.issueCount}</strong>
            </button>
          ))}
        </section>
        <section>
          <h2>Projects</h2>
          {state.projects.map((project) => (
            <div className="linear-project" key={project.id}>{project.name}</div>
          ))}
        </section>
        <button className="linear-reset" type="button" onClick={resetDemo}>Reset demo seed</button>
      </aside>

      <main className="linear-main">
        <header className="linear-header">
          <div>
            <p>{team?.key}</p>
            <h1>{team?.name ?? "Team"}</h1>
          </div>
          <input value={query} placeholder="Search issues" onChange={(event) => setQuery(event.target.value)} />
        </header>

        <section className="linear-create">
          <input value={newTitle} placeholder="Create issue" onChange={(event) => setNewTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") createIssue(); }} />
          <button type="button" onClick={createIssue}>Create</button>
        </section>

        <section className="linear-workspace">
          <div className="linear-board">
            {states.map((workflowState) => (
              <section className="linear-column" key={workflowState.id}>
                <h2>
                  <span style={{ background: workflowState.color }} />
                  {workflowState.name}
                </h2>
                {issues
                  .filter((issue) => issue.stateId === workflowState.id)
                  .map((issue) => (
                    <button className={issue.id === selected?.id ? "selected" : ""} type="button" key={issue.id} onClick={() => setSelectedId(issue.id)}>
                      <strong>{issue.identifier}</strong>
                      <span>{issue.title}</span>
                      <small>{priorityLabel(issue.priority)} · {assigneeName(issue.assigneeId, state.users)}</small>
                    </button>
                  ))}
              </section>
            ))}
          </div>

          <aside className="linear-detail">
            {selected ? (
              <>
                <header>
                  <p>{selected.identifier}</p>
                  <h2>{selected.title}</h2>
                </header>
                <textarea value={selected.description ?? ""} onChange={(event) => mock.updateIssue(selected.id, { description: event.target.value })} />
                <div className="linear-fields">
                  <label>
                    State
                    <select value={selected.stateId} onChange={(event) => mock.updateIssue(selected.id, { stateId: event.target.value })}>
                      {states.map((workflowState) => <option key={workflowState.id} value={workflowState.id}>{workflowState.name}</option>)}
                    </select>
                  </label>
                  <label>
                    Assignee
                    <select value={selected.assigneeId ?? ""} onChange={(event) => mock.updateIssue(selected.id, { assigneeId: event.target.value || undefined })}>
                      <option value="">Unassigned</option>
                      {state.users.map((user) => <option key={user.id} value={user.id}>{user.displayName}</option>)}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select value={selected.priority} onChange={(event) => mock.updateIssue(selected.id, { priority: Number(event.target.value) as LinearPriority })}>
                      {[0, 1, 2, 3, 4].map((priority) => <option key={priority} value={priority}>{priorityLabel(priority as LinearPriority)}</option>)}
                    </select>
                  </label>
                </div>
                <button className="linear-archive" type="button" onClick={() => mock.archiveIssue(selected.id)}>Archive</button>
                <section className="linear-comments">
                  <h3>Comments</h3>
                  {selectedComments.map((item) => (
                    <article key={item.id}>
                      <strong>{assigneeName(item.userId, state.users)}</strong>
                      <p>{item.body}</p>
                    </article>
                  ))}
                  <form onSubmit={(event) => { event.preventDefault(); if (comment.trim()) { mock.createComment({ issueId: selected.id, body: comment }); setComment(""); } }}>
                    <input value={comment} placeholder="Add comment" onChange={(event) => setComment(event.target.value)} />
                    <button type="submit">Comment</button>
                  </form>
                </section>
              </>
            ) : (
              <div className="linear-empty">Select an issue.</div>
            )}
          </aside>
        </section>
      </main>
    </div>
  );
}

function assigneeName(id: string | undefined, users: Array<{ id: string; displayName: string }>): string {
  if (!id) return "Unassigned";
  return users.find((user) => user.id === id)?.displayName ?? id;
}

function priorityLabel(priority: LinearPriority): string {
  if (priority === 0) return "No priority";
  if (priority === 1) return "Urgent";
  if (priority === 2) return "High";
  if (priority === 3) return "Medium";
  return "Low";
}
