import React from "react";
import { createRoot } from "react-dom/client";
import { createSalesforceMock, demoSeed } from "../index";
import { SalesforceMockApp } from "./SalesforceMockApp";
import "./styles.css";

const mock = createSalesforceMock({
  now: "2026-06-01T15:00:00.000Z",
  seed: demoSeed,
});

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SalesforceMockApp mock={mock} />
  </React.StrictMode>,
);
