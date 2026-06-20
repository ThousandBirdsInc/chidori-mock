import { useEffect, useMemo, useState } from "react";
import { demoSeed } from "../seed";
import type { SlackMock } from "../service";
import type { SlackChannel, SlackMessage } from "../types";
import "./styles.css";

export interface SlackMockAppProps {
  mock: SlackMock;
}

export function SlackMockApp({ mock }: SlackMockAppProps) {
  const [state, setState] = useState(() => mock.snapshot());
  useEffect(() => mock.subscribe(() => setState(mock.snapshot())), [mock]);
  const [activeChannelId, setActiveChannelId] = useState(state.channels[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const [threadTs, setThreadTs] = useState<string | null>(null);
  const [threadDraft, setThreadDraft] = useState("");
  const [search, setSearch] = useState("");
  const [fileTitle, setFileTitle] = useState("");

  const activeChannel = state.channels.find((channel) => channel.id === activeChannelId) ?? state.channels[0];
  const messages = useMemo(
    () =>
      state.messages
        .filter((message) => message.channel === activeChannel?.id)
        .filter((message) => !message.deleted)
        .filter((message) => !message.thread_ts || message.thread_ts === message.ts)
        .filter((message) => !search || message.text.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => Number(a.ts) - Number(b.ts)),
    [activeChannel?.id, search, state.messages],
  );
  const threadMessages = threadTs
    ? state.messages
        .filter((message) => message.channel === activeChannel?.id)
        .filter((message) => !message.deleted)
        .filter((message) => message.ts === threadTs || message.thread_ts === threadTs)
        .sort((a, b) => Number(a.ts) - Number(b.ts))
    : [];

  function sendMessage() {
    if (!draft.trim() || !activeChannel) return;
    mock.postMessage({ channel: activeChannel.id, text: draft });
    setDraft("");
  }

  function sendReply() {
    if (!threadDraft.trim() || !activeChannel || !threadTs) return;
    mock.postMessage({ channel: activeChannel.id, text: threadDraft, thread_ts: threadTs });
    setThreadDraft("");
  }

  function uploadFile() {
    if (!fileTitle.trim() || !activeChannel) return;
    mock.uploadFile({ channels: [activeChannel.id], filename: `${fileTitle.toLowerCase().replaceAll(" ", "-")}.txt`, title: fileTitle, content: `Mock file: ${fileTitle}` });
    setFileTitle("");
  }

  function resetDemo() {
    mock.reset({
      team: demoSeed.team!,
      users: demoSeed.users!,
      channels: demoSeed.channels!,
      messages: demoSeed.messages!,
      files: demoSeed.files!,
      currentUserId: demoSeed.currentUserId!,
    });
    setActiveChannelId(demoSeed.channels![0].id);
    setThreadTs(null);
    setSearch("");
  }

  return (
    <div className="slack-shell">
      <aside className="slack-workspace">
        <div>
          <h1>{state.team.name}</h1>
          <span>{state.users.find((user) => user.id === state.currentUserId)?.real_name}</span>
        </div>
        <nav>
          <Section title="Channels" channels={state.channels.filter((channel) => !channel.is_im)} active={activeChannel?.id} onSelect={setActiveChannelId} />
          <Section title="Direct messages" channels={state.channels.filter((channel) => channel.is_im)} active={activeChannel?.id} onSelect={setActiveChannelId} />
        </nav>
        <button className="slack-reset" type="button" onClick={resetDemo}>
          Reset demo seed
        </button>
      </aside>

      <main className="slack-main">
        <header className="slack-header">
          <div>
            <h2>{activeChannel ? channelTitle(activeChannel) : "No channel"}</h2>
            <p>{activeChannel?.purpose.value || activeChannel?.topic.value || `${activeChannel?.num_members ?? 0} members`}</p>
          </div>
          <input value={search} placeholder="Search this conversation" onChange={(event) => setSearch(event.target.value)} />
        </header>

        <section className="slack-content">
          <div className="slack-timeline">
            {messages.map((message) => (
              <MessageView
                key={message.ts}
                message={message}
                users={state.users}
                onReact={() => mock.addReaction(message.channel, message.ts, "eyes")}
                onThread={() => setThreadTs(message.ts)}
                onDelete={() => mock.deleteMessage(message.channel, message.ts)}
              />
            ))}
            <form className="slack-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
              <input value={draft} placeholder={`Message ${activeChannel ? channelTitle(activeChannel) : ""}`} onChange={(event) => setDraft(event.target.value)} />
              <button type="submit">Send</button>
            </form>
            <form className="slack-file" onSubmit={(event) => { event.preventDefault(); uploadFile(); }}>
              <input value={fileTitle} placeholder="Attach mock file title" onChange={(event) => setFileTitle(event.target.value)} />
              <button type="submit">Upload</button>
            </form>
          </div>

          {threadTs ? (
            <aside className="slack-thread">
              <header>
                <h3>Thread</h3>
                <button type="button" onClick={() => setThreadTs(null)}>×</button>
              </header>
              <div className="slack-thread-list">
                {threadMessages.map((message) => (
                  <MessageView key={message.ts} message={message} users={state.users} compact onReact={() => mock.addReaction(message.channel, message.ts, "eyes")} onThread={() => undefined} onDelete={() => mock.deleteMessage(message.channel, message.ts)} />
                ))}
              </div>
              <form className="slack-composer" onSubmit={(event) => { event.preventDefault(); sendReply(); }}>
                <input value={threadDraft} placeholder="Reply in thread" onChange={(event) => setThreadDraft(event.target.value)} />
                <button type="submit">Reply</button>
              </form>
            </aside>
          ) : null}
        </section>
      </main>
    </div>
  );
}

function Section({ title, channels, active, onSelect }: { title: string; channels: SlackChannel[]; active?: string; onSelect: (id: string) => void }) {
  return (
    <section>
      <h2>{title}</h2>
      {channels.map((channel) => (
        <button className={channel.id === active ? "active" : ""} type="button" key={channel.id} onClick={() => onSelect(channel.id)}>
          {channelTitle(channel)}
        </button>
      ))}
    </section>
  );
}

function MessageView({
  message,
  users,
  onReact,
  onThread,
  onDelete,
  compact,
}: {
  message: SlackMessage;
  users: Array<{ id: string; real_name: string; name: string }>;
  onReact: () => void;
  onThread: () => void;
  onDelete: () => void;
  compact?: boolean;
}) {
  const user = users.find((item) => item.id === message.user);
  return (
    <article className={`slack-message ${compact ? "compact" : ""}`}>
      <div className="slack-avatar">{(user?.real_name ?? message.username ?? "?").slice(0, 1)}</div>
      <div>
        <header>
          <strong>{user?.real_name ?? message.username ?? message.user}</strong>
          <time>{formatTs(message.ts)}</time>
        </header>
        <p>{message.text}</p>
        {message.files?.length ? (
          <div className="slack-files">
            {message.files.map((file) => (
              <span key={file.id}>{file.title} · {file.size} bytes</span>
            ))}
          </div>
        ) : null}
        {message.reactions?.length ? (
          <div className="slack-reactions">
            {message.reactions.map((reaction) => (
              <span key={reaction.name}>:{reaction.name}: {reaction.count}</span>
            ))}
          </div>
        ) : null}
        <footer>
          <button type="button" onClick={onReact}>React</button>
          <button type="button" onClick={onThread}>Thread {message.reply_count ? `(${message.reply_count})` : ""}</button>
          <button type="button" onClick={onDelete}>Delete</button>
        </footer>
      </div>
    </article>
  );
}

function channelTitle(channel: SlackChannel): string {
  return channel.is_im ? `@${channel.name}` : `#${channel.name}`;
}

function formatTs(ts: string): string {
  return new Date(Number(ts.split(".")[0]) * 1000).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
