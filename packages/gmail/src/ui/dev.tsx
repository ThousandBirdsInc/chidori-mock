import React from "react";
import { createRoot } from "react-dom/client";
import { createGmailMock, demoSeed } from "../index";
import { GmailMockApp } from "./GmailMockApp";
import "./styles.css";

const mock = createGmailMock({
  now: "2026-06-01T16:30:00.000Z",
  seed: demoSeed,
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <GmailMockApp mock={mock} />
  </React.StrictMode>,
);
