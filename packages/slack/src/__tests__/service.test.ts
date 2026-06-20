import { describe, expect, it } from "vitest";
import { createSlackClient, createSlackMock, demoSeed, handleSlackApiRequest } from "../index";

describe("SlackMock service", () => {
  it("creates isolated seeded mock instances", () => {
    const first = createSlackMock({ now: "2026-06-01T17:00:00.000Z", seed: demoSeed });
    const second = createSlackMock({ now: "2026-06-01T17:00:00.000Z", seed: demoSeed });

    first.postMessage({ channel: "CPROJECT1", text: "Only first" });

    expect(first.history({ channel: "CPROJECT1" }).messages).toHaveLength(2);
    expect(second.history({ channel: "CPROJECT1" }).messages).toHaveLength(1);
  });

  it("lists users and conversations", () => {
    const mock = createSlackMock({ seed: demoSeed });

    expect(mock.authTest().team).toBe("Chidori Demo");
    expect(mock.listUsers().members).toHaveLength(3);
    expect(mock.listConversations({ types: "public_channel" }).channels.map((channel) => channel.name)).toEqual(["general", "project-launch"]);
  });

  it("posts, updates, deletes, and reads channel history", () => {
    const mock = createSlackMock({ now: "2026-06-01T17:00:00.000Z", seed: demoSeed });

    const posted = mock.postMessage({ channel: "CPROJECT1", text: "Draft launch update" });
    expect(posted.ok).toBe(true);
    expect(posted.message.text).toBe("Draft launch update");

    const updated = mock.updateMessage("CPROJECT1", posted.ts, "Final launch update");
    expect(updated.message.text).toBe("Final launch update");

    expect(mock.history({ channel: "CPROJECT1" }).messages[0].text).toBe("Final launch update");

    mock.deleteMessage("CPROJECT1", posted.ts);
    expect(mock.history({ channel: "CPROJECT1" }).messages.map((message) => message.ts)).not.toContain(posted.ts);
  });

  it("supports threads and reactions", () => {
    const mock = createSlackMock({ now: "2026-06-01T17:00:00.000Z", seed: demoSeed });

    const parent = mock.postMessage({ channel: "CPROJECT1", text: "Parent" });
    const reply = mock.postMessage({ channel: "CPROJECT1", text: "Reply", thread_ts: parent.ts });
    expect(reply.message.thread_ts).toBe(parent.ts);

    mock.addReaction("CPROJECT1", parent.ts, "eyes");
    const replies = mock.replies({ channel: "CPROJECT1", ts: parent.ts });

    expect(replies.messages).toHaveLength(2);
    expect(replies.messages[0].reply_count).toBe(1);
    expect(replies.messages[0].reactions?.[0].name).toBe("eyes");
  });

  it("uploads files and searches messages", () => {
    const mock = createSlackMock({ now: "2026-06-01T17:00:00.000Z", seed: demoSeed });

    const upload = mock.uploadFile({ channels: ["CPROJECT1"], filename: "notes.txt", title: "Meeting Notes", content: "Follow up with customer" });
    expect(upload.file.name).toBe("notes.txt");

    const search = mock.searchMessages("has:file in:project-launch");
    expect(search.messages.total).toBeGreaterThanOrEqual(2);
  });
});

describe("Slack client facade", () => {
  it("returns Slack-like ok responses", async () => {
    const mock = createSlackMock({ seed: demoSeed });
    const client = createSlackClient(mock);

    const posted = await client.chat.postMessage({ channel: "CPROJECT1", text: "From client" });
    expect(posted.ok).toBe(true);

    const history = await client.conversations.history({ channel: "CPROJECT1" });
    expect(history.ok).toBe(true);
    expect(history.messages.some((message) => message.text === "From client")).toBe(true);
  });
});

describe("Slack REST-style adapter", () => {
  it("routes common Slack API endpoints", () => {
    const mock = createSlackMock({ seed: demoSeed });

    const posted = handleSlackApiRequest(mock, {
      method: "POST",
      path: "/api/chat.postMessage",
      body: { channel: "CPROJECT1", text: "From API" },
    });
    expect((posted.body as { ok: boolean }).ok).toBe(true);

    const searched = handleSlackApiRequest(mock, {
      method: "GET",
      path: "/api/search.messages",
      query: { query: "From API" },
    });
    expect((searched.body as { messages: { total: number } }).messages.total).toBe(1);
  });
});
