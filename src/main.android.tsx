import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";
import App from "@/genova/App";
import { BoardErrorBoundary } from "@/genova/components/BoardErrorBoundary";
import { applyThemePreference, getStoredThemePreference } from "@/genova/utils/uiPreferences";

applyThemePreference(getStoredThemePreference());

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BoardErrorBoundary title="Erro inesperado no GENOVA">
      <App />
    </BoardErrorBoundary>
  </React.StrictMode>
);
