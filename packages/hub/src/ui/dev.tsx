import React from "react";
import { createRoot } from "react-dom/client";
import { HubApp } from "./HubApp";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HubApp />
  </React.StrictMode>,
);
