import { encodeBase64Url } from "./service";
import { defaultLabels } from "./state";
import type { GmailDraft, GmailMessage, GmailSeed, GmailUser } from "./types";

export const demoUser: GmailUser = {
  id: "me",
  emailAddress: "ada@example.com",
  displayName: "Ada Lovelace",
};

function message(input: {
  id: string;
  threadId?: string;
  labels: string[];
  from: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  attachments?: Array<{ id: string; filename: string; mimeType: string; size: number; data?: string }>;
}): GmailMessage {
  const threadId = input.threadId ?? input.id;
  return {
    id: input.id,
    threadId,
    labelIds: input.labels,
    snippet: input.body.replace(/\s+/g, " ").slice(0, 160),
    historyId: "1",
    internalDate: String(new Date(input.date).getTime()),
    sizeEstimate: input.body.length,
    attachments: input.attachments,
    payload: {
      partId: "",
      mimeType: "text/plain",
      filename: "",
      headers: [
        { name: "From", value: input.from },
        { name: "To", value: input.to },
        { name: "Subject", value: input.subject },
        { name: "Date", value: new Date(input.date).toUTCString() },
      ],
      body: {
        size: input.body.length,
        data: encodeBase64Url(input.body),
      },
      parts: input.attachments?.map((attachment, index) => ({
        partId: String(index + 1),
        mimeType: attachment.mimeType,
        filename: attachment.filename,
        headers: [{ name: "Content-Disposition", value: `attachment; filename="${attachment.filename}"` }],
        body: { attachmentId: attachment.id, size: attachment.size, data: attachment.data },
      })),
    },
  };
}

export const demoMessages: GmailMessage[] = [
  message({
    id: "msg_schedule_request",
    labels: ["INBOX", "UNREAD", "IMPORTANT", "CATEGORY_PRIMARY"],
    from: "morgan@example.com",
    to: "ada@example.com",
    subject: "Can we meet this week?",
    body: "Hi Ada, can we meet this week to review the launch timeline? Tuesday or Wednesday afternoon would work for me.",
    date: "2026-06-01T16:10:00.000Z",
  }),
  message({
    id: "msg_launch_brief",
    labels: ["INBOX", "CATEGORY_PRIMARY"],
    from: "grace@example.com",
    to: "ada@example.com",
    subject: "Launch brief attached",
    body: "Attached is the current launch brief. Please review the owner list before our planning session.",
    date: "2026-06-01T15:40:00.000Z",
    attachments: [{ id: "att_launch_brief", filename: "launch-brief.txt", mimeType: "text/plain", size: 128, data: encodeBase64Url("Launch brief fixture") }],
  }),
  message({
    id: "msg_reply_thread_1",
    threadId: "thread_customer",
    labels: ["INBOX", "CATEGORY_PRIMARY"],
    from: "customer@example.com",
    to: "ada@example.com",
    subject: "Re: Proposal questions",
    body: "Thanks for the proposal. Could you clarify implementation timing and support coverage?",
    date: "2026-05-31T18:00:00.000Z",
  }),
  message({
    id: "msg_reply_thread_2",
    threadId: "thread_customer",
    labels: ["SENT"],
    from: "ada@example.com",
    to: "customer@example.com",
    subject: "Re: Proposal questions",
    body: "Happy to clarify. Implementation typically takes two weeks and support coverage is included.",
    date: "2026-05-31T19:00:00.000Z",
  }),
  message({
    id: "msg_newsletter",
    labels: ["TRASH"],
    from: "newsletter@example.com",
    to: "ada@example.com",
    subject: "Weekly digest",
    body: "A weekly digest that has been moved to trash.",
    date: "2026-05-30T12:00:00.000Z",
  }),
];

export const demoDrafts: GmailDraft[] = [
  {
    id: "draft_followup",
    message: message({
      id: "msg_draft_followup",
      labels: ["DRAFT"],
      from: "ada@example.com",
      to: "morgan@example.com",
      subject: "Re: Can we meet this week?",
      body: "Hi Morgan, Tuesday afternoon works. I can send a calendar invite.",
      date: "2026-06-01T16:20:00.000Z",
    }),
  },
];

export const demoSeed: GmailSeed = {
  users: [demoUser],
  currentUserId: demoUser.id,
  labels: [
    ...defaultLabels(),
    {
      id: "Label_customers",
      name: "Customers",
      type: "user",
      messageListVisibility: "show",
      labelListVisibility: "labelShow",
      color: { textColor: "#ffffff", backgroundColor: "#0b8043" },
      messagesTotal: 0,
      messagesUnread: 0,
      threadsTotal: 0,
      threadsUnread: 0,
    },
  ],
  messages: demoMessages,
  drafts: demoDrafts,
};
