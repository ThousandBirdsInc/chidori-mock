import { GmailMockError } from "./errors";
import type { GmailMock } from "./service";
import type { GmailLabel, GmailMessage, GmailModifyRequest, GmailSearchOptions, GmailSendRequest } from "./types";

export interface GmailApiRequest {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | string[] | undefined>;
  body?: unknown;
}

export interface GmailApiResponse<T = unknown> {
  status: number;
  headers: Record<string, string>;
  body?: T;
}

export function handleGmailApiRequest(mock: GmailMock, request: GmailApiRequest): GmailApiResponse {
  try {
    return route(mock, request);
  } catch (error) {
    if (error instanceof GmailMockError) {
      return json(error.status, error.toJSON());
    }
    throw error;
  }
}

function route(mock: GmailMock, request: GmailApiRequest): GmailApiResponse {
  const url = new URL(request.path, "https://gmail.googleapis.com");
  const path = url.pathname.replace(/\/+$/, "");
  const query = request.query ?? {};

  if (request.method === "GET" && path === "/gmail/v1/users/me/profile") {
    return json(200, mock.getProfile());
  }

  if (path === "/gmail/v1/users/me/labels") {
    if (request.method === "GET") return json(200, mock.listLabels());
    if (request.method === "POST") return json(200, mock.createLabel(request.body as Partial<GmailLabel>));
  }

  const labelMatch = path.match(/^\/gmail\/v1\/users\/me\/labels\/([^/]+)$/);
  if (labelMatch) {
    const id = decodeURIComponent(labelMatch[1]);
    if (request.method === "GET") return json(200, mock.getLabel(id));
    if (request.method === "PUT" || request.method === "PATCH") return json(200, mock.updateLabel(id, request.body as Partial<GmailLabel>));
    if (request.method === "DELETE") {
      mock.deleteLabel(id);
      return { status: 204, headers: {} };
    }
  }

  if (path === "/gmail/v1/users/me/messages") {
    if (request.method === "GET") return json(200, mock.listMessages(searchOptions(query)));
    if (request.method === "POST") return json(200, mock.insertMessage(request.body as Partial<GmailMessage> | GmailSendRequest));
  }

  if (request.method === "POST" && path === "/gmail/v1/users/me/messages/send") {
    return json(200, mock.send(request.body as GmailSendRequest));
  }

  const messageActionMatch = path.match(/^\/gmail\/v1\/users\/me\/messages\/([^/]+)\/(modify|trash|untrash)$/);
  if (messageActionMatch && request.method === "POST") {
    const id = decodeURIComponent(messageActionMatch[1]);
    const action = messageActionMatch[2];
    if (action === "modify") return json(200, mock.modifyMessage(id, request.body as GmailModifyRequest));
    if (action === "trash") return json(200, mock.trashMessage(id));
    return json(200, mock.untrashMessage(id));
  }

  const messageMatch = path.match(/^\/gmail\/v1\/users\/me\/messages\/([^/]+)$/);
  if (messageMatch) {
    const id = decodeURIComponent(messageMatch[1]);
    if (request.method === "GET") return json(200, mock.getMessage(id));
    if (request.method === "DELETE") {
      mock.deleteMessage(id);
      return { status: 204, headers: {} };
    }
  }

  if (path === "/gmail/v1/users/me/threads" && request.method === "GET") {
    return json(200, mock.listThreads(searchOptions(query)));
  }

  const threadActionMatch = path.match(/^\/gmail\/v1\/users\/me\/threads\/([^/]+)\/(modify|trash)$/);
  if (threadActionMatch && request.method === "POST") {
    const id = decodeURIComponent(threadActionMatch[1]);
    return json(200, threadActionMatch[2] === "modify" ? mock.modifyThread(id, request.body as GmailModifyRequest) : mock.trashThread(id));
  }

  const threadMatch = path.match(/^\/gmail\/v1\/users\/me\/threads\/([^/]+)$/);
  if (threadMatch && request.method === "GET") {
    return json(200, mock.getThread(decodeURIComponent(threadMatch[1])));
  }

  if (path === "/gmail/v1/users/me/drafts") {
    if (request.method === "GET") return json(200, mock.listDrafts());
    if (request.method === "POST") return json(200, mock.createDraft(request.body as GmailSendRequest));
  }

  const draftSendMatch = path.match(/^\/gmail\/v1\/users\/me\/drafts\/([^/]+)\/send$/);
  if (draftSendMatch && request.method === "POST") return json(200, mock.sendDraft(decodeURIComponent(draftSendMatch[1])));

  const draftMatch = path.match(/^\/gmail\/v1\/users\/me\/drafts\/([^/]+)$/);
  if (draftMatch) {
    const id = decodeURIComponent(draftMatch[1]);
    if (request.method === "GET") return json(200, mock.getDraft(id));
    if (request.method === "PUT") return json(200, mock.updateDraft(id, request.body as GmailSendRequest));
    if (request.method === "DELETE") {
      mock.deleteDraft(id);
      return { status: 204, headers: {} };
    }
  }

  return json(404, {
    error: {
      code: 404,
      message: `Unsupported mock endpoint: ${request.method} ${request.path}`,
      errors: [{ domain: "global", reason: "notFound", message: "Unsupported mock endpoint" }],
    },
  });
}

function json<T>(status: number, body: T): GmailApiResponse<T> {
  return { status, headers: { "content-type": "application/json" }, body };
}

function searchOptions(query: GmailApiRequest["query"]): GmailSearchOptions {
  return {
    q: stringQuery(query?.q),
    labelIds: arrayQuery(query?.labelIds),
    includeSpamTrash: boolQuery(query?.includeSpamTrash),
    maxResults: numberQuery(query?.maxResults),
  };
}

function stringQuery(value: string | number | boolean | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value === undefined ? undefined : String(value);
}

function arrayQuery(value: string | number | boolean | string[] | undefined): string[] | undefined {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(",").filter(Boolean);
  return undefined;
}

function boolQuery(value: string | number | boolean | string[] | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value === true || value === "true";
}

function numberQuery(value: string | number | boolean | string[] | undefined): number | undefined {
  if (value === undefined || Array.isArray(value)) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
