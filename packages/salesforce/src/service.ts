import { invalidField, malformedQuery, notFound, requiredFieldMissing } from "./errors";
import { applySnapshot, clone, createStore, emit, objectNames, recordUrl, snapshot, type SalesforceMockStore } from "./state";
import type {
  Account,
  Contact,
  Lead,
  Opportunity,
  SalesforceCreateResponse,
  SalesforceDeleteResponse,
  SalesforceListResponse,
  SalesforceMockOptions,
  SalesforceObjectName,
  SalesforceQueryResult,
  SalesforceRecord,
  SalesforceRecordInput,
  SalesforceRecordMap,
  SalesforceSnapshot,
} from "./types";

const requiredFields: Record<SalesforceObjectName, string[]> = {
  Account: ["Name"],
  Contact: ["LastName"],
  Lead: ["LastName", "Company"],
  Opportunity: ["Name", "StageName", "CloseDate"],
  Task: ["Subject"],
  Note: ["Title", "ParentId"],
};

export class SalesforceMock {
  readonly store: SalesforceMockStore;
  private readonly initialSnapshot: SalesforceSnapshot;

  constructor(options: SalesforceMockOptions = {}) {
    this.store = createStore(options);
    this.initialSnapshot = snapshot(this.store);
  }

  subscribe(listener: () => void): () => void {
    this.store.listeners.add(listener);
    return () => this.store.listeners.delete(listener);
  }

  snapshot(): SalesforceSnapshot {
    return snapshot(this.store);
  }

  reset(seed?: SalesforceSnapshot): void {
    applySnapshot(this.store, seed ?? this.initialSnapshot);
  }

  list<T extends SalesforceObjectName>(type: T, options: { includeDeleted?: boolean; limit?: number } = {}): SalesforceListResponse<SalesforceRecordMap[T]> {
    assertObject(type);
    const records = Array.from(this.store.records[type].values())
      .filter((record) => options.includeDeleted || !record.IsDeleted)
      .slice(0, options.limit ?? undefined)
      .map(clone);
    return { totalSize: records.length, done: true, records };
  }

  retrieve<T extends SalesforceObjectName>(type: T, id: string): SalesforceRecordMap[T] {
    assertObject(type);
    const record = this.store.records[type].get(id);
    if (!record || record.IsDeleted) {
      throw notFound(type, id);
    }
    return clone(record);
  }

  create<T extends SalesforceObjectName>(type: T, input: SalesforceRecordInput<T>): SalesforceCreateResponse {
    assertObject(type);
    const record = this.buildRecord(type, input);
    this.store.records[type].set(record.Id, record as never);
    emit(this.store);
    return { id: record.Id, success: true, errors: [] };
  }

  createAndReturn<T extends SalesforceObjectName>(type: T, input: SalesforceRecordInput<T>): SalesforceRecordMap[T] {
    const result = this.create(type, input);
    return this.retrieve(type, result.id);
  }

  update<T extends SalesforceObjectName>(type: T, id: string, input: SalesforceRecordInput<T>): SalesforceDeleteResponse {
    const existing = this.retrieve(type, id);
    const next = this.normalizeRecord(type, {
      ...existing,
      ...input,
      Id: id,
      attributes: existing.attributes,
      CreatedDate: existing.CreatedDate,
      LastModifiedDate: this.store.now().toISOString(),
      OwnerId: input.OwnerId ?? existing.OwnerId,
    } as SalesforceRecordMap[T]);
    this.store.records[type].set(id, next as never);
    emit(this.store);
    return { success: true, errors: [] };
  }

  patch<T extends SalesforceObjectName>(type: T, id: string, input: SalesforceRecordInput<T>): SalesforceDeleteResponse {
    return this.update(type, id, input);
  }

  delete(type: SalesforceObjectName, id: string): SalesforceDeleteResponse {
    const existing = this.retrieve(type, id);
    this.store.records[type].set(id, { ...existing, IsDeleted: true, LastModifiedDate: this.store.now().toISOString() } as never);
    emit(this.store);
    return { success: true, errors: [] };
  }

  query(soql: string): SalesforceQueryResult {
    const parsed = parseSoql(soql);
    const records = this.list(parsed.type, { includeDeleted: false }).records
      .filter((record) => matchesWhere(record, parsed.where))
      .sort((a, b) => sortRecords(a, b, parsed.orderBy))
      .slice(0, parsed.limit ?? undefined)
      .map((record) => projectRecord(record, parsed.fields));
    return { totalSize: records.length, done: true, records };
  }

  convertLead(
    leadId: string,
    options: { convertedStatus?: string; opportunityName?: string; createOpportunity?: boolean } = {},
  ): { success: true; accountId: string; contactId: string; opportunityId?: string; errors: [] } {
    const lead = this.retrieve("Lead", leadId);
    if (lead.IsConverted) {
      throw invalidField("Lead is already converted", ["Id"]);
    }
    const account = this.createAndReturn("Account", {
      Name: lead.Company,
      Phone: lead.Phone,
      Description: `Converted from lead ${lead.Id}`,
    });
    const contact = this.createAndReturn("Contact", {
      FirstName: lead.FirstName,
      LastName: lead.LastName,
      Email: lead.Email,
      Phone: lead.Phone,
      Title: lead.Title,
      AccountId: account.Id,
    });
    const opportunity =
      options.createOpportunity === false
        ? undefined
        : this.createAndReturn("Opportunity", {
            Name: options.opportunityName ?? `${lead.Company} Opportunity`,
            AccountId: account.Id,
            StageName: "Prospecting",
            CloseDate: new Date(this.store.now().getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          });
    this.update("Lead", lead.Id, {
      Status: (options.convertedStatus as Lead["Status"]) ?? "Closed - Converted",
      IsConverted: true,
      ConvertedAccountId: account.Id,
      ConvertedContactId: contact.Id,
      ConvertedOpportunityId: opportunity?.Id,
    });
    return { success: true, accountId: account.Id, contactId: contact.Id, opportunityId: opportunity?.Id, errors: [] };
  }

  private buildRecord<T extends SalesforceObjectName>(type: T, input: SalesforceRecordInput<T>): SalesforceRecordMap[T] {
    assertRequiredFields(type, input);
    const now = this.store.now().toISOString();
    const id = this.store.nextId(type);
    const base = {
      Id: id,
      attributes: { type, url: recordUrl(type, id) },
      CreatedDate: now,
      LastModifiedDate: now,
      OwnerId: input.OwnerId ?? this.store.currentUserId,
      IsDeleted: false,
      ...input,
    };
    return this.normalizeRecord(type, base as unknown as SalesforceRecordMap[T]);
  }

  private normalizeRecord<T extends SalesforceObjectName>(type: T, record: SalesforceRecordMap[T]): SalesforceRecordMap[T] {
    assertRequiredFields(type, record as unknown as Record<string, unknown>);
    if (type === "Contact") {
      const contact = record as Contact;
      return { ...contact, Name: [contact.FirstName, contact.LastName].filter(Boolean).join(" ") } as SalesforceRecordMap[T];
    }
    if (type === "Lead") {
      const lead = record as Lead;
      return {
        ...lead,
        Name: [lead.FirstName, lead.LastName].filter(Boolean).join(" "),
        Status: lead.Status ?? "Open - Not Contacted",
        IsConverted: lead.IsConverted ?? false,
      } as SalesforceRecordMap[T];
    }
    if (type === "Opportunity") {
      const opportunity = record as Opportunity;
      const probability = opportunity.Probability ?? stageProbability(opportunity.StageName);
      return { ...opportunity, Probability: probability } as SalesforceRecordMap[T];
    }
    if (type === "Task") {
      return { Status: "Not Started", Priority: "Normal", ...record } as SalesforceRecordMap[T];
    }
    return record;
  }
}

function assertObject(type: string): asserts type is SalesforceObjectName {
  if (!objectNames.includes(type as SalesforceObjectName)) {
    throw invalidField(`Unsupported sObject type: ${type}`);
  }
}

function assertRequiredFields(type: SalesforceObjectName, input: Record<string, unknown>): void {
  for (const field of requiredFields[type]) {
    if (input[field] === undefined || input[field] === null || input[field] === "") {
      throw requiredFieldMissing(field);
    }
  }
}

function stageProbability(stage: Opportunity["StageName"]): number {
  if (stage === "Closed Won") return 100;
  if (stage === "Closed Lost") return 0;
  if (stage === "Negotiation/Review") return 90;
  if (stage === "Proposal/Price Quote") return 75;
  if (stage === "Needs Analysis") return 35;
  if (stage === "Qualification") return 20;
  return 10;
}

interface ParsedSoql {
  fields: string[];
  type: SalesforceObjectName;
  where?: { field: string; value: string };
  orderBy?: { field: string; direction: "ASC" | "DESC" };
  limit?: number;
}

function parseSoql(soql: string): ParsedSoql {
  const normalized = soql.trim().replace(/\s+/g, " ");
  const match = normalized.match(/^SELECT (.+) FROM (\w+)(?: WHERE (\w+) *= *'([^']*)')?(?: ORDER BY (\w+)(?: (ASC|DESC))?)?(?: LIMIT (\d+))?$/i);
  if (!match) {
    throw malformedQuery("Only simple SELECT ... FROM ... WHERE field = 'value' ORDER BY field LIMIT n queries are supported");
  }
  const type = match[2] as SalesforceObjectName;
  assertObject(type);
  return {
    fields: match[1].split(",").map((field) => field.trim()),
    type,
    where: match[3] ? { field: match[3], value: match[4] } : undefined,
    orderBy: match[5] ? { field: match[5], direction: (match[6]?.toUpperCase() as "ASC" | "DESC" | undefined) ?? "ASC" } : undefined,
    limit: match[7] ? Number(match[7]) : undefined,
  };
}

function matchesWhere(record: SalesforceRecord, where: ParsedSoql["where"]): boolean {
  if (!where) {
    return true;
  }
  return String((record as unknown as Record<string, unknown>)[where.field] ?? "") === where.value;
}

function sortRecords(a: SalesforceRecord, b: SalesforceRecord, orderBy: ParsedSoql["orderBy"]): number {
  if (!orderBy) {
    return 0;
  }
  const left = String((a as unknown as Record<string, unknown>)[orderBy.field] ?? "");
  const right = String((b as unknown as Record<string, unknown>)[orderBy.field] ?? "");
  const result = left.localeCompare(right);
  return orderBy.direction === "DESC" ? -result : result;
}

function projectRecord(record: SalesforceRecord, fields: string[]): Record<string, unknown> {
  if (fields.length === 1 && fields[0] === "FIELDS(ALL)") {
    return clone(record) as unknown as Record<string, unknown>;
  }
  const source = record as unknown as Record<string, unknown>;
  return Object.fromEntries(fields.map((field) => [field, source[field]]));
}
