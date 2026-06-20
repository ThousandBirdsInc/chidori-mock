import { describe, expect, it } from "vitest";
import { getHubAppMetadata, hubAppMetadata } from "../index";

describe("hub catalog", () => {
  it("lists every implemented mock app", () => {
    expect(hubAppMetadata.map((app) => app.id)).toEqual(["calendar", "gmail", "salesforce", "slack", "linear"]);
  });

  it("includes package references and navigation metadata", () => {
    for (const app of hubAppMetadata) {
      expect(app.packageName).toMatch(/^@chidori-mock\//);
      expect(app.route).toBe(`#/${app.id}`);
      expect(app.devCommand).toMatch(/^npm run dev:/);
      expect(app.standaloneUrl).toMatch(/^http:\/\/127\.0\.0\.1:/);
      expect(app.capabilities.length).toBeGreaterThan(0);
    }
  });

  it("resolves apps by id", () => {
    expect(getHubAppMetadata("gmail")?.name).toBe("Gmail");
    expect(getHubAppMetadata("missing")).toBeUndefined();
  });
});
