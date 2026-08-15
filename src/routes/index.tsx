import { createHashRouter } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { DashboardPage } from "@/pages/dashboard/DashboardPage";
import { SystemPage } from "@/pages/system/SystemPage";
import { PlannedPage } from "@/pages/planned/PlannedPage";

const routes = [
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "monitoring/system", element: <SystemPage /> },
      { path: "*", element: <PlannedPage /> },
    ],
  },
];

export const appRouter = () => createRouter(routes);

function createRouter(routeConfig: typeof routes) {
  // In the Tauri webview a hash router is the most robust choice. In a plain
  // browser it also works without server rewrites.
  return createHashRouter(routeConfig);
}
