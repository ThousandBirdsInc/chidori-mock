import React from "react";
import { createRoot } from "react-dom/client";
import { createLinearMock, demoSeed } from "../index";
import { LinearMockApp } from "./LinearMockApp";
import "./styles.css";

const mock = createLinearMock({
  now: "2026-06-01T17:30:00.000Z",
  seed: demoSeed,
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LinearMockApp mock={mock} />
  </React.StrictMode>,
);
