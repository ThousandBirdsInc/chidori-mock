import React from "react";
import { createRoot } from "react-dom/client";
import { createGoogleCalendarMock, demoSeed } from "../index";
import { GoogleCalendarMockApp } from "./GoogleCalendarMockApp";
import "./styles.css";

const mock = createGoogleCalendarMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: demoSeed,
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <GoogleCalendarMockApp mock={mock} />
  </React.StrictMode>,
);
