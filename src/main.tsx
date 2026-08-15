import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { appRouter } from "@/routes";
import { initTheme } from "@/stores/theme";
import "@/index.css";

initTheme();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <RouterProvider router={appRouter()} />
  </StrictMode>,
);
