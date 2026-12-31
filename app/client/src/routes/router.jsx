import {
  createBrowserRouter,
} from "react-router";

import { AppLayout } from "../layout/AppLayout";
import { LearnPage } from "../pages/LearnPage";
import { NowPage } from "../pages/NowPage";
import { ProjectPage } from "../pages/ProjectPage";
import { ReliabilityPage } from "../pages/ReliabilityPage";
import { TodayPage } from "../pages/TodayPage";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <NowPage />,
      },
      {
        path: "/today",
        element: <TodayPage />,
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
        element: <ProjectPage />,
      },
    ],
  },
]);
