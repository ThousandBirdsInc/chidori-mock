export type SystemLabelId =
  | "INBOX"
  | "SENT"
  | "DRAFT"
  | "TRASH"
  | "SPAM"
  | "STARRED"
  | "UNREAD"
  | "IMPORTANT"
  | "CATEGORY_PRIMARY";

export type LabelType = "system" | "user";

export interface GmailUser {
  id: string;
  emailAddress: string;
  displayName: string;
}

export interface GmailLabel {
  id: string;
  name: string;
  type: LabelType;
  messageListVisibility?: "show" | "hide";
  labelListVisibility?: "labelShow" | "labelHide";
  color?: {
    textColor: string;
    backgroundColor: string;
  };
  messagesTotal: number;
  messagesUnread: number;
  threadsTotal: number;
  threadsUnread: number;
}

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailMessagePartBody {
  attachmentId?: string;
  size: number;
  data?: string;
}

export interface GmailMessagePart {
  partId: string;
  mimeType: string;
  filename?: string;
  headers: GmailHeader[];
  body: GmailMessagePartBody;
  parts?: GmailMessagePart[];
}

export interface GmailAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  data?: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  historyId: string;
  internalDate: string;
  payload: GmailMessagePart;
  sizeEstimate: number;
  raw?: string;
  attachments?: GmailAttachment[];
}

export interface GmailThread {
  id: string;
  historyId: string;
  snippet: string;
  messages: GmailMessage[];
}

export interface GmailDraft {
  id: string;
  message: GmailMessage;
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

export interface GmailMockOptions {
  currentUser?: Partial<GmailUser>;
  now?: string | Date;
  seed?: GmailSeed;
}

export interface GmailSeed {
  users?: GmailUser[];
  currentUserId?: string;
  labels?: GmailLabel[];
  messages?: GmailMessage[];
  drafts?: GmailDraft[];
}

export interface GmailSnapshot {
  users: GmailUser[];
  currentUserId: string;
  labels: GmailLabel[];
  messages: GmailMessage[];
  drafts: GmailDraft[];
  historyId: string;
}

export interface GmailListResponse<T> {
  resultSizeEstimate: number;
  nextPageToken?: string;
  messages?: T[];
  threads?: T[];
  labels?: T[];
  drafts?: T[];
}

export interface GmailModifyRequest {
  addLabelIds?: string[];
  removeLabelIds?: string[];
}

export interface GmailSendRequest {
  raw?: string;
  message?: Partial<GmailMessage>;
  to?: string[];
  cc?: string[];
  bcc?: string[];
  subject?: string;
  body?: string;
  attachments?: GmailAttachment[];
}

export interface GmailSearchOptions {
  q?: string;
  labelIds?: string[];
  includeSpamTrash?: boolean;
  maxResults?: number;
}
