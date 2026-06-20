import { createGmailMock, demoSeed as gmailSeed } from "@chidori-mock/gmail";
import { GmailMockApp } from "@chidori-mock/gmail/ui";
import { createGoogleCalendarMock, demoSeed as googleCalendarSeed } from "@chidori-mock/google-calendar";
import { GoogleCalendarMockApp } from "@chidori-mock/google-calendar/ui";
import { createLinearMock, demoSeed as linearSeed } from "@chidori-mock/linear";
import { LinearMockApp } from "@chidori-mock/linear/ui";
import { createSalesforceMock, demoSeed as salesforceSeed } from "@chidori-mock/salesforce";
import { SalesforceMockApp } from "@chidori-mock/salesforce/ui";
import { createSlackMock, demoSeed as slackSeed } from "@chidori-mock/slack";
import { SlackMockApp } from "@chidori-mock/slack/ui";
import { createElement, type ComponentType } from "react";
import { hubAppMetadata, type HubAppId, type HubAppMetadata } from "./metadata";

export type { HubAppId };

export interface HubAppDefinition extends HubAppMetadata {
  App: ComponentType;
}

const calendarMock = createGoogleCalendarMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: googleCalendarSeed,
});

const gmailMock = createGmailMock({
  now: "2026-06-01T16:30:00.000Z",
  seed: gmailSeed,
});

const salesforceMock = createSalesforceMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: salesforceSeed,
});

const slackMock = createSlackMock({
  now: "2026-06-01T17:00:00.000Z",
  seed: slackSeed,
});

const linearMock = createLinearMock({
  now: "2026-06-01T17:30:00.000Z",
  seed: linearSeed,
});

const appComponents: Record<HubAppId, ComponentType> = {
  calendar: () => createElement(GoogleCalendarMockApp, { mock: calendarMock }),
  gmail: () => createElement(GmailMockApp, { mock: gmailMock }),
  salesforce: () => createElement(SalesforceMockApp, { mock: salesforceMock }),
  slack: () => createElement(SlackMockApp, { mock: slackMock }),
  linear: () => createElement(LinearMockApp, { mock: linearMock }),
};

export const hubApps: HubAppDefinition[] = hubAppMetadata.map((app) => ({
  ...app,
  App: appComponents[app.id],
}));

export function getHubApp(id: string | undefined): HubAppDefinition | undefined {
  return hubApps.find((app) => app.id === id);
}
