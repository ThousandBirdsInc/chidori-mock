import { describe, expect, it } from "vitest";
import { createSalesforceClient, createSalesforceMock, demoSeed, handleSalesforceApiRequest } from "../index";
import { SalesforceMockError } from "../errors";

describe("SalesforceMock service", () => {
  it("creates isolated seeded mock instances", () => {
    const first = createSalesforceMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });
    const second = createSalesforceMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    first.create("Account", { Name: "Only First" });

    expect(first.list("Account").totalSize).toBe(3);
    expect(second.list("Account").totalSize).toBe(2);
  });

  it("supports account CRUD with Salesforce-like responses", () => {
    const mock = createSalesforceMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    const created = mock.create("Account", { Name: "Example Corp", Industry: "Technology" });
    expect(created.success).toBe(true);
    expect(created.id).toMatch(/^001/);

    const account = mock.retrieve("Account", created.id);
    expect(account.attributes.type).toBe("Account");
    expect(account.Name).toBe("Example Corp");

    mock.patch("Account", created.id, { Phone: "+1 555 0100" });
    expect(mock.retrieve("Account", created.id).Phone).toBe("+1 555 0100");

    mock.delete("Account", created.id);
    expect(() => mock.retrieve("Account", created.id)).toThrow(SalesforceMockError);
    expect(mock.list("Account").records.map((record) => record.Id)).not.toContain(created.id);
  });

  it("validates required fields", () => {
    const mock = createSalesforceMock({ seed: demoSeed });

    expect(() => mock.create("Account", {})).toThrow("Required fields are missing: [Name]");
    expect(() => mock.create("Lead", { LastName: "Missing Company" })).toThrow("Required fields are missing: [Company]");
  });

  it("queries records with a simple SOQL subset", () => {
    const mock = createSalesforceMock({ seed: demoSeed });

    const result = mock.query("SELECT Id, Name FROM Account WHERE Industry = 'Technology' ORDER BY Name LIMIT 5");

    expect(result.totalSize).toBe(1);
    expect(result.records).toEqual([{ Id: "001000000000102AAA", Name: "Northwind Analytics" }]);
  });

  it("converts leads into related records", () => {
    const mock = createSalesforceMock({ now: "2026-06-01T15:00:00.000Z", seed: demoSeed });

    const result = mock.convertLead("00Q000000000101AAA", { opportunityName: "Beacon Health Pilot" });

    expect(result.success).toBe(true);
    expect(mock.retrieve("Lead", "00Q000000000101AAA").IsConverted).toBe(true);
    expect(mock.retrieve("Account", result.accountId).Name).toBe("Beacon Health");
    expect(mock.retrieve("Contact", result.contactId).LastName).toBe("Torres");
    expect(result.opportunityId ? mock.retrieve("Opportunity", result.opportunityId).Name : undefined).toBe("Beacon Health Pilot");
  });
});

describe("Salesforce client facade", () => {
  it("supports JSforce-like sobject operations", async () => {
    const mock = createSalesforceMock({ seed: demoSeed });
    const client = createSalesforceClient(mock);

    const created = await client.sobject("Task").create({ Subject: "Call customer", WhatId: "001000000000101AAA" });
    expect(created.success).toBe(true);

    await client.sobject("Task").update(created.id, { Status: "Completed" });
    expect((await client.sobject("Task").retrieve(created.id)).Status).toBe("Completed");

    const queried = await client.query("SELECT Id, Subject FROM Task WHERE Status = 'Completed'");
    expect(queried.records).toEqual([{ Id: created.id, Subject: "Call customer" }]);
  });
});

describe("Salesforce REST-style adapter", () => {
  it("routes common Salesforce endpoints", () => {
    const mock = createSalesforceMock({ seed: demoSeed });

    const created = handleSalesforceApiRequest(mock, {
      method: "POST",
      path: "/services/data/v61.0/sobjects/Account",
      body: { Name: "REST Account", Industry: "Energy" },
    });

    expect(created.status).toBe(201);
    const id = (created.body as { id: string }).id;

    const retrieved = handleSalesforceApiRequest(mock, {
      method: "GET",
      path: `/services/data/v61.0/sobjects/Account/${id}`,
    });
    expect((retrieved.body as { Name: string }).Name).toBe("REST Account");

    const queried = handleSalesforceApiRequest(mock, {
      method: "GET",
      path: "/services/data/v61.0/query",
      query: { q: "SELECT Id, Name FROM Account WHERE Industry = 'Energy'" },
    });
    expect((queried.body as { totalSize: number }).totalSize).toBe(1);
  });
});
