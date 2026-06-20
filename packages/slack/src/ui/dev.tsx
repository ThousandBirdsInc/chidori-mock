import React from "react";
import { createRoot } from "react-dom/client";
import { createSlackMock, demoSeed } from "../index";
import { SlackMockApp } from "./SlackMockApp";
import "./styles.css";

const mock = createSlackMock({
  now: "2026-06-01T17:00:00.000Z",
  seed: demoSeed,
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SlackMockApp mock={mock} />
  </React.StrictMode>,
);
