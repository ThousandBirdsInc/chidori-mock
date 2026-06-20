import { SalesforceMockError } from "./errors";
import type { SalesforceMock } from "./service";
import type { SalesforceObjectName, SalesforceRecordInput } from "./types";

export interface SalesforceApiRequest {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

export interface SalesforceApiResponse<T = unknown> {
  status: number;
  headers: Record<string, string>;
  body?: T;
}

export function handleSalesforceApiRequest(mock: SalesforceMock, request: SalesforceApiRequest): SalesforceApiResponse {
  try {
    return route(mock, request);
  } catch (error) {
    if (error instanceof SalesforceMockError) {
      return json(error.status, error.toJSON());
    }
    throw error;
  }
}

function route(mock: SalesforceMock, request: SalesforceApiRequest): SalesforceApiResponse {
  const url = new URL(request.path, "https://mock.salesforce.local");
  const path = url.pathname.replace(/\/+$/, "");

  if (request.method === "GET" && path.match(/^\/services\/data\/v[\d.]+\/query$/)) {
    return json(200, mock.query(String(request.query?.q ?? url.searchParams.get("q") ?? "")));
  }

  const collectionMatch = path.match(/^\/services\/data\/v[\d.]+\/sobjects\/(\w+)$/);
  if (collectionMatch) {
    const type = collectionMatch[1] as SalesforceObjectName;
    if (request.method === "GET") {
      return json(200, mock.list(type));
    }
    if (request.method === "POST") {
      return json(201, mock.create(type, request.body as SalesforceRecordInput<typeof type>));
    }
  }

  const recordMatch = path.match(/^\/services\/data\/v[\d.]+\/sobjects\/(\w+)\/([^/]+)$/);
  if (recordMatch) {
    const type = recordMatch[1] as SalesforceObjectName;
    const id = decodeURIComponent(recordMatch[2]);
    if (request.method === "GET") {
      return json(200, mock.retrieve(type, id));
    }
    if (request.method === "PATCH") {
      return json(204, mock.patch(type, id, request.body as SalesforceRecordInput<typeof type>));
    }
    if (request.method === "DELETE") {
      return json(204, mock.delete(type, id));
    }
  }

  if (request.method === "POST" && path.match(/^\/services\/data\/v[\d.]+\/lead\/convert$/)) {
    const body = request.body as { leadId: string; convertedStatus?: string; opportunityName?: string; createOpportunity?: boolean };
    return json(200, mock.convertLead(body.leadId, body));
  }

  return json(404, [{ message: `Unsupported mock endpoint: ${request.method} ${request.path}`, errorCode: "NOT_FOUND", fields: [] }]);
}

function json<T>(status: number, body: T): SalesforceApiResponse<T> {
  return { status, headers: { "content-type": "application/json" }, body };
}
