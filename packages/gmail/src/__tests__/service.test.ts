import { describe, expect, it } from "vitest";
import { createGmailClient, createGmailMock, demoSeed, handleGmailApiRequest } from "../index";
import { GmailMockError } from "../errors";

describe("GmailMock service", () => {
  it("creates isolated seeded mock instances", () => {
    const first = createGmailMock({ now: "2026-06-01T16:30:00.000Z", seed: demoSeed });
    const second = createGmailMock({ now: "2026-06-01T16:30:00.000Z", seed: demoSeed });

    first.send({ to: ["new@example.com"], subject: "Only first", body: "Hello" });

    expect(first.listMessages({ labelIds: ["SENT"] }).resultSizeEstimate).toBe(2);
    expect(second.listMessages({ labelIds: ["SENT"] }).resultSizeEstimate).toBe(1);
  });

  it("lists, searches, reads, modifies, trashes, untrashes, and deletes messages", () => {
    const mock = createGmailMock({ now: "2026-06-01T16:30:00.000Z", seed: demoSeed });

    const inbox = mock.listMessages({ labelIds: ["INBOX"] });
    expect(inbox.resultSizeEstimate).toBe(3);

    const search = mock.listMessages({ q: "from:morgan@example.com is:unread" });
    expect(search.messages?.[0].id).toBe("msg_schedule_request");

    const read = mock.modifyMessage("msg_schedule_request", { removeLabelIds: ["UNREAD"] });
    expect(read.labelIds).not.toContain("UNREAD");

    const archived = mock.modifyMessage("msg_schedule_request", { removeLabelIds: ["INBOX"] });
    expect(archived.labelIds).not.toContain("INBOX");

    const trashed = mock.trashMessage("msg_schedule_request");
    expect(trashed.labelIds).toContain("TRASH");

    const untrashed = mock.untrashMessage("msg_schedule_request");
    expect(untrashed.labelIds).toContain("INBOX");

    mock.deleteMessage("msg_schedule_request");
    expect(() => mock.getMessage("msg_schedule_request")).toThrow(GmailMockError);
  });

  it("supports labels", () => {
    const mock = createGmailMock({ seed: demoSeed });

    const label = mock.createLabel({ name: "Follow Up" });
    expect(label.type).toBe("user");

    mock.modifyMessage("msg_launch_brief", { addLabelIds: [label.id] });
    expect(mock.listMessages({ labelIds: [label.id] }).messages?.[0].id).toBe("msg_launch_brief");

    mock.updateLabel(label.id, { name: "Follow-up" });
    expect(mock.getLabel(label.id).name).toBe("Follow-up");

    mock.deleteLabel(label.id);
    expect(() => mock.getLabel(label.id)).toThrow(GmailMockError);
  });

  it("groups threads and modifies a full thread", () => {
    const mock = createGmailMock({ seed: demoSeed });

    const thread = mock.getThread("thread_customer");
    expect(thread.messages).toHaveLength(2);

    mock.modifyThread("thread_customer", { addLabelIds: ["STARRED"] });
    expect(mock.getThread("thread_customer").messages.every((message) => message.labelIds.includes("STARRED"))).toBe(true);
  });

  it("supports drafts and send", () => {
    const mock = createGmailMock({ now: "2026-06-01T16:30:00.000Z", seed: demoSeed });

    const draft = mock.createDraft({ to: ["morgan@example.com"], subject: "Meeting", body: "Tuesday works." });
    expect(mock.getDraft(draft.id).message.labelIds).toContain("DRAFT");

    const updated = mock.updateDraft(draft.id, { to: ["morgan@example.com"], subject: "Meeting", body: "Wednesday works." });
    expect(updated.message.snippet).toBe("Wednesday works.");

    const sent = mock.sendDraft(draft.id);
    expect(sent.labelIds).toEqual(["SENT"]);
    expect(() => mock.getDraft(draft.id)).toThrow(GmailMockError);

    const direct = mock.send({ to: ["grace@example.com"], subject: "Direct", body: "Sent directly." });
    expect(direct.labelIds).toEqual(["SENT"]);
  });
});

describe("Gmail client facade", () => {
  it("returns googleapis-like response wrappers", async () => {
    const mock = createGmailMock({ seed: demoSeed });
    const client = createGmailClient(mock);

    const profile = await client.users.getProfile();
    expect(profile.status).toBe(200);
    expect(profile.data.emailAddress).toBe("ada@example.com");

    const sent = await client.users.messages.send({ requestBody: { to: ["x@example.com"], subject: "Hi", body: "Hello" } });
    expect(sent.data.labelIds).toEqual(["SENT"]);

    const deleted = await client.users.messages.delete({ id: sent.data.id });
    expect(deleted.status).toBe(204);
  });
});

describe("Gmail REST-style adapter", () => {
  it("routes common Gmail endpoints", () => {
    const mock = createGmailMock({ seed: demoSeed });

    const sent = handleGmailApiRequest(mock, {
      method: "POST",
      path: "/gmail/v1/users/me/messages/send",
      body: { to: ["api@example.com"], subject: "API", body: "Created through API" },
    });
    expect(sent.status).toBe(200);

    const listed = handleGmailApiRequest(mock, {
      method: "GET",
      path: "/gmail/v1/users/me/messages",
      query: { q: "subject:API", labelIds: ["SENT"] },
    });
    expect((listed.body as { resultSizeEstimate: number }).resultSizeEstimate).toBe(1);
  });
});
