import { useEffect, useMemo, useState } from "react";
import { demoSeed } from "../seed";
import { decodeBase64Url } from "../service";
import type { GmailMessage } from "../types";
import type { GmailMock } from "../service";
import "./styles.css";

export interface GmailMockAppProps {
  mock: GmailMock;
}

interface ComposeDraft {
  id?: string;
  to: string;
  subject: string;
  body: string;
}

const primaryLabels = ["INBOX", "STARRED", "SENT", "DRAFT", "TRASH", "SPAM"];

export function GmailMockApp({ mock }: GmailMockAppProps) {
  const [state, setState] = useState(() => mock.snapshot());
  useEffect(() => mock.subscribe(() => setState(mock.snapshot())), [mock]);
  const [activeLabel, setActiveLabel] = useState("INBOX");
  const [query, setQuery] = useState("");
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [compose, setCompose] = useState<ComposeDraft | null>(null);

  const label = state.labels.find((item) => item.id === activeLabel);
  const messages = useMemo(
    () =>
      state.messages
        .filter((message) => activeLabel === "ALL" || message.labelIds.includes(activeLabel))
        .filter((message) => activeLabel === "TRASH" || activeLabel === "SPAM" || (!message.labelIds.includes("TRASH") && !message.labelIds.includes("SPAM")))
        .filter((message) => !query || matchesUiQuery(message, query))
        .sort((a, b) => Number(b.internalDate) - Number(a.internalDate)),
    [activeLabel, query, state.messages],
  );
  const selected = messages.find((message) => message.id === selectedMessageId) ?? messages[0] ?? null;
  const selectedThread = selected ? state.messages.filter((message) => message.threadId === selected.threadId).sort((a, b) => Number(a.internalDate) - Number(b.internalDate)) : [];

  function resetDemo() {
    mock.reset({
      users: demoSeed.users!,
      currentUserId: demoSeed.currentUserId!,
      labels: demoSeed.labels!,
      messages: demoSeed.messages!,
      drafts: demoSeed.drafts!,
      historyId: "1",
    });
    setActiveLabel("INBOX");
    setSelectedMessageId(null);
    setCompose(null);
  }

  function openDraft(message: GmailMessage) {
    const draft = state.drafts.find((item) => item.message.id === message.id);
    setCompose({
      id: draft?.id,
      to: header(message, "To"),
      subject: header(message, "Subject"),
      body: bodyText(message),
    });
  }

  function saveDraft() {
    if (!compose) return;
    const request = { to: compose.to.split(",").map((value) => value.trim()).filter(Boolean), subject: compose.subject, body: compose.body };
    if (compose.id) {
      mock.updateDraft(compose.id, request);
    } else {
      mock.createDraft(request);
    }
    setCompose(null);
    setActiveLabel("DRAFT");
  }

  function sendCompose() {
    if (!compose) return;
    if (compose.id) {
      mock.updateDraft(compose.id, { to: compose.to.split(",").map((value) => value.trim()).filter(Boolean), subject: compose.subject, body: compose.body });
      mock.sendDraft(compose.id);
    } else {
      mock.send({ to: compose.to.split(",").map((value) => value.trim()).filter(Boolean), subject: compose.subject, body: compose.body });
    }
    setCompose(null);
    setActiveLabel("SENT");
  }

  return (
    <div className="gmail-shell">
      <aside className="gmail-sidebar">
        <div className="gmail-brand">Gmail</div>
        <button className="gmail-compose" type="button" onClick={() => setCompose({ to: "", subject: "", body: "" })}>
          Compose
        </button>
        <nav>
          {[...primaryLabels, "ALL"].map((labelId) => {
            const item = state.labels.find((entry) => entry.id === labelId);
            return (
              <button className={labelId === activeLabel ? "active" : ""} type="button" key={labelId} onClick={() => { setActiveLabel(labelId); setSelectedMessageId(null); }}>
                <span>{item?.name ?? "All Mail"}</span>
                {item?.messagesUnread ? <strong>{item.messagesUnread}</strong> : null}
              </button>
            );
          })}
        </nav>
        <section className="gmail-labels">
          <h2>Labels</h2>
          {state.labels
            .filter((item) => item.type === "user")
            .map((item) => (
              <button className={item.id === activeLabel ? "active" : ""} type="button" key={item.id} onClick={() => setActiveLabel(item.id)}>
                {item.name}
              </button>
            ))}
        </section>
        <section className="gmail-account">
          <strong>{state.users.find((user) => user.id === state.currentUserId)?.displayName}</strong>
          <span>{state.users.find((user) => user.id === state.currentUserId)?.emailAddress}</span>
          <button type="button" onClick={resetDemo}>
            Reset demo seed
          </button>
        </section>
      </aside>

      <main className="gmail-main">
        <header className="gmail-toolbar">
          <input value={query} placeholder="Search mail" onChange={(event) => setQuery(event.target.value)} />
          <div>
            <strong>{label?.name ?? "All Mail"}</strong>
            <span>{messages.length} messages</span>
          </div>
        </header>

        <section className="gmail-workspace">
          <div className="gmail-list">
            {messages.map((message) => (
              <button
                className={`${message.id === selected?.id ? "selected" : ""} ${message.labelIds.includes("UNREAD") ? "unread" : ""}`}
                type="button"
                key={message.id}
                onClick={() => {
                  setSelectedMessageId(message.id);
                  if (message.labelIds.includes("UNREAD")) mock.modifyMessage(message.id, { removeLabelIds: ["UNREAD"] });
                }}
              >
                <span>{header(message, activeLabel === "SENT" || activeLabel === "DRAFT" ? "To" : "From")}</span>
                <strong>{header(message, "Subject")}</strong>
                <small>{message.snippet}</small>
                <time>{formatDate(message.internalDate)}</time>
              </button>
            ))}
          </div>

          <article className="gmail-reader">
            {selected ? (
              <>
                <div className="gmail-reader-head">
                  <div>
                    <h1>{header(selected, "Subject")}</h1>
                    <p>
                      {selectedThread.length} message{selectedThread.length === 1 ? "" : "s"} in thread
                    </p>
                  </div>
                  <div className="gmail-actions">
                    {selected.labelIds.includes("DRAFT") ? <button type="button" onClick={() => openDraft(selected)}>Edit draft</button> : null}
                    <button type="button" onClick={() => mock.modifyThread(selected.threadId, { removeLabelIds: ["INBOX"] })}>Archive</button>
                    <button type="button" onClick={() => mock.trashThread(selected.threadId)}>Trash</button>
                    <button type="button" onClick={() => mock.modifyThread(selected.threadId, { addLabelIds: ["STARRED"] })}>Star</button>
                  </div>
                </div>
                <div className="gmail-thread">
                  {selectedThread.map((message) => (
                    <section className="gmail-thread-message" key={message.id}>
                      <header>
                        <div>
                          <strong>{header(message, "From")}</strong>
                          <span>to {header(message, "To")}</span>
                        </div>
                        <time>{formatDate(message.internalDate)}</time>
                      </header>
                      <p>{bodyText(message)}</p>
                      {message.attachments?.length ? (
                        <div className="gmail-attachments">
                          {message.attachments.map((attachment) => (
                            <span key={attachment.id}>{attachment.filename} · {attachment.size} bytes</span>
                          ))}
                        </div>
                      ) : null}
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <div className="gmail-empty">No messages.</div>
            )}
          </article>
        </section>
      </main>

      {compose ? (
        <form className="gmail-composer" onSubmit={(event) => { event.preventDefault(); sendCompose(); }}>
          <header>
            <strong>{compose.id ? "Edit draft" : "New Message"}</strong>
            <button type="button" onClick={() => setCompose(null)}>×</button>
          </header>
          <input value={compose.to} placeholder="Recipients" onChange={(event) => setCompose({ ...compose, to: event.target.value })} />
          <input value={compose.subject} placeholder="Subject" onChange={(event) => setCompose({ ...compose, subject: event.target.value })} />
          <textarea value={compose.body} onChange={(event) => setCompose({ ...compose, body: event.target.value })} />
          <footer>
            <button type="button" onClick={saveDraft}>Save draft</button>
            <button className="gmail-send" type="submit">Send</button>
          </footer>
        </form>
      ) : null}
    </div>
  );
}

function header(message: GmailMessage, name: string): string {
  return message.payload.headers.find((item) => item.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function bodyText(message: GmailMessage): string {
  return message.payload.body.data ? decodeBase64Url(message.payload.body.data) : message.snippet;
}

function matchesUiQuery(message: GmailMessage, query: string): boolean {
  const target = [message.snippet, bodyText(message), ...message.payload.headers.map((item) => item.value)].join(" ").toLowerCase();
  return target.includes(query.toLowerCase());
}

function formatDate(internalDate: string): string {
  return new Date(Number(internalDate)).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
