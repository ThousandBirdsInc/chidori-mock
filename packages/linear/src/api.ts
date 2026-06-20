import type { LinearMock } from "./service";

export interface LinearApiRequest {
  method: "POST";
  path: string;
  body?: {
    query?: string;
    variables?: Record<string, unknown>;
  };
}

export interface LinearApiResponse<T = unknown> {
  status: number;
  headers: Record<string, string>;
  body: T;
}

export function handleLinearApiRequest(mock: LinearMock, request: LinearApiRequest): LinearApiResponse {
  if (request.method === "POST" && new URL(request.path, "https://api.linear.app").pathname === "/graphql") {
    return {
      status: 200,
      headers: { "content-type": "application/json" },
      body: mock.executeGraphQL(request.body?.query ?? "", request.body?.variables ?? {}),
    };
  }
  return {
    status: 404,
    headers: { "content-type": "application/json" },
    body: { data: null, errors: [{ message: "Unsupported Linear mock endpoint", extensions: { code: "NOT_FOUND" } }] },
  };
}
