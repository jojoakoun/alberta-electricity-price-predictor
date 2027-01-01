import {
  createBrowserRouter,
  Navigate,
} from "react-router";

import { AppLayout } from "../layout/AppLayout";
import { LearnPage } from "../pages/LearnPage";
import { MarketPage } from "../pages/MarketPage";
import { ReliabilityPage } from "../pages/ReliabilityPage";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <MarketPage />,
      },
      {
        path: "/today",
        element: <Navigate to="/" replace />,
      },
      {
        path: "/reliability",
        element: <ReliabilityPage />,
      },
      {
        path: "/learn",
        element: <LearnPage />,
      },
      {
        path: "/project",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
