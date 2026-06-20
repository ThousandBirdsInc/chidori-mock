export type SalesforceObjectName = "Account" | "Contact" | "Lead" | "Opportunity" | "Task" | "Note";

export type LeadStatus = "Open - Not Contacted" | "Working - Contacted" | "Closed - Converted" | "Closed - Not Converted";
export type OpportunityStage =
  | "Prospecting"
  | "Qualification"
  | "Needs Analysis"
  | "Proposal/Price Quote"
  | "Negotiation/Review"
  | "Closed Won"
  | "Closed Lost";
export type TaskStatus = "Not Started" | "In Progress" | "Completed" | "Waiting on someone else" | "Deferred";
export type TaskPriority = "High" | "Normal" | "Low";

export interface SalesforceUser {
  Id: string;
  Username: string;
  Email: string;
  Name: string;
  TimeZoneSidKey: string;
}

export interface SalesforceAttributes {
  type: SalesforceObjectName;
  url: string;
}

export interface SalesforceRecordBase {
  Id: string;
  attributes: SalesforceAttributes;
  CreatedDate: string;
  LastModifiedDate: string;
  OwnerId: string;
  IsDeleted?: boolean;
}

export interface Account extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Account" };
  Name: string;
  Website?: string;
  Phone?: string;
  Industry?: string;
  Type?: string;
  BillingCity?: string;
  BillingState?: string;
  BillingCountry?: string;
  Description?: string;
  AnnualRevenue?: number;
  NumberOfEmployees?: number;
}

export interface Contact extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Contact" };
  FirstName?: string;
  LastName: string;
  Name: string;
  Email?: string;
  Phone?: string;
  Title?: string;
  AccountId?: string;
  MailingCity?: string;
  MailingState?: string;
  MailingCountry?: string;
  Description?: string;
}

export interface Lead extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Lead" };
  FirstName?: string;
  LastName: string;
  Name: string;
  Company: string;
  Email?: string;
  Phone?: string;
  Title?: string;
  Status: LeadStatus;
  LeadSource?: string;
  Rating?: "Hot" | "Warm" | "Cold";
  IsConverted: boolean;
  ConvertedAccountId?: string;
  ConvertedContactId?: string;
  ConvertedOpportunityId?: string;
}

export interface Opportunity extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Opportunity" };
  Name: string;
  AccountId?: string;
  StageName: OpportunityStage;
  CloseDate: string;
  Amount?: number;
  Probability?: number;
  Description?: string;
  NextStep?: string;
}

export interface Task extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Task" };
  Subject: string;
  Status: TaskStatus;
  Priority: TaskPriority;
  ActivityDate?: string;
  WhoId?: string;
  WhatId?: string;
  Description?: string;
}

export interface Note extends SalesforceRecordBase {
  attributes: SalesforceAttributes & { type: "Note" };
  Title: string;
  Body?: string;
  ParentId: string;
}

export interface SalesforceRecordMap {
  Account: Account;
  Contact: Contact;
  Lead: Lead;
  Opportunity: Opportunity;
  Task: Task;
  Note: Note;
}

export type SalesforceRecord = SalesforceRecordMap[SalesforceObjectName];
export type SalesforceRecordInput<T extends SalesforceObjectName> = Partial<Omit<SalesforceRecordMap[T], "Id" | "attributes" | "CreatedDate" | "LastModifiedDate" | "OwnerId">> &
  Partial<Pick<SalesforceRecordBase, "OwnerId">>;

export interface SalesforceMockOptions {
  currentUser?: Partial<SalesforceUser>;
  now?: string | Date;
  seed?: SalesforceSeed;
}

export interface SalesforceSeed {
  users?: SalesforceUser[];
  currentUserId?: string;
  records?: Partial<{ [K in SalesforceObjectName]: SalesforceRecordMap[K][] }>;
}

export interface SalesforceSnapshot {
  users: SalesforceUser[];
  currentUserId: string;
  records: { [K in SalesforceObjectName]: SalesforceRecordMap[K][] };
}

export interface SalesforceListResponse<T extends SalesforceRecord> {
  totalSize: number;
  done: boolean;
  records: T[];
}

export interface SalesforceCreateResponse {
  id: string;
  success: true;
  errors: [];
}

export interface SalesforceDeleteResponse {
  success: true;
  errors: [];
}

export interface SalesforceQueryResult {
  totalSize: number;
  done: boolean;
  records: Array<Record<string, unknown>>;
}
