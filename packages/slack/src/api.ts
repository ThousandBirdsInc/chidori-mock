import { asSlackResponse, type SlackMock } from "./service";
import type { SlackPostMessageRequest } from "./types";

export interface SlackApiRequest {
  method: "GET" | "POST";
  path: string;
  query?: Record<string, string | number | boolean | string[] | undefined>;
  body?: Record<string, unknown>;
}

export interface SlackApiResponse<T = unknown> {
  status: number;
  headers: Record<string, string>;
  body: T;
}

export function handleSlackApiRequest(mock: SlackMock, request: SlackApiRequest): SlackApiResponse {
  const path = new URL(request.path, "https://slack.com").pathname.replace(/\/+$/, "");
  const params = { ...(request.query ?? {}), ...(request.body ?? {}) };
  const body = route(mock, path, params);
  return { status: body && typeof body === "object" && "ok" in body && body.ok === false ? 200 : 200, headers: { "content-type": "application/json" }, body };
}

function route(mock: SlackMock, path: string, params: Record<string, unknown>) {
  if (path === "/api/auth.test") return asSlackResponse(() => mock.authTest());
  if (path === "/api/users.list") return asSlackResponse(() => mock.listUsers());
  if (path === "/api/users.info") return asSlackResponse(() => mock.infoUser(String(params.user)));
  if (path === "/api/conversations.list") return asSlackResponse(() => mock.listConversations({ types: stringParam(params.types), exclude_archived: boolParam(params.exclude_archived) }));
  if (path === "/api/conversations.info") return asSlackResponse(() => mock.infoConversation(String(params.channel)));
  if (path === "/api/conversations.join") return asSlackResponse(() => mock.joinConversation(String(params.channel)));
  if (path === "/api/conversations.history")
    return asSlackResponse(() =>
      mock.history({
        channel: String(params.channel),
        latest: stringParam(params.latest),
        oldest: stringParam(params.oldest),
        inclusive: boolParam(params.inclusive),
        limit: numberParam(params.limit),
      }),
    );
  if (path === "/api/conversations.replies") return asSlackResponse(() => mock.replies({ channel: String(params.channel), ts: String(params.ts), limit: numberParam(params.limit) }));
  if (path === "/api/chat.postMessage") return asSlackResponse(() => mock.postMessage(params as unknown as SlackPostMessageRequest));
  if (path === "/api/chat.update") return asSlackResponse(() => mock.updateMessage(String(params.channel), String(params.ts), String(params.text)));
  if (path === "/api/chat.delete") return asSlackResponse(() => mock.deleteMessage(String(params.channel), String(params.ts)));
  if (path === "/api/reactions.add") return asSlackResponse(() => mock.addReaction(String(params.channel), String(params.timestamp), String(params.name)));
  if (path === "/api/reactions.remove") return asSlackResponse(() => mock.removeReaction(String(params.channel), String(params.timestamp), String(params.name)));
  if (path === "/api/files.upload")
    return asSlackResponse(() =>
      mock.uploadFile({
        channels: arrayParam(params.channels),
        filename: String(params.filename),
        title: stringParam(params.title),
        content: stringParam(params.content),
        filetype: stringParam(params.filetype),
        mimetype: stringParam(params.mimetype),
      }),
    );
  if (path === "/api/search.messages") return asSlackResponse(() => mock.searchMessages(String(params.query)));
  return { ok: false, error: "unknown_method" };
}

function stringParam(value: unknown): string | undefined {
  return value === undefined ? undefined : String(value);
}

function boolParam(value: unknown): boolean | undefined {
  if (value === undefined) return undefined;
  return value === true || value === "true";
}

function numberParam(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function arrayParam(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(",").map((item) => item.trim()).filter(Boolean);
  return [];
}
