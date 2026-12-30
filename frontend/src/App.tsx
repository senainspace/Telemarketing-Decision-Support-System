import { lazy, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { HomeRedirect, RequireAuth, RequireRole } from './auth/guards';
import AppLayout from './layout/AppLayout';
import Login from './pages/Login';

// Pages are split so Recharts is only downloaded with the pages that draw charts.
const CallQueue = lazy(() => import('./pages/CallQueue'));
const QueueMonitor = lazy(() => import('./pages/QueueMonitor'));
const Callbacks = lazy(() => import('./pages/Callbacks'));
const MyPerformance = lazy(() => import('./pages/MyPerformance'));
const Overview = lazy(() => import('./pages/Overview'));
const CampaignPlanner = lazy(() => import('./pages/CampaignPlanner'));
const TeamPerformance = lazy(() => import('./pages/TeamPerformance'));
const BiAssistant = lazy(() => import('./pages/BiAssistant'));
const DataPipeline = lazy(() => import('./pages/DataPipeline'));

const PAGES: [string, ReactNode][] = [
  ['/queue', <CallQueue />],
  ['/monitor', <QueueMonitor />],
  ['/callbacks', <Callbacks />],
  ['/me', <MyPerformance />],
  ['/overview', <Overview />],
  ['/planner', <CampaignPlanner />],
  ['/team', <TeamPerformance />],
  ['/bi', <BiAssistant />],
  ['/pipeline', <DataPipeline />],
];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        {PAGES.map(([path, element]) => (
          <Route key={path} path={path} element={<RequireRole path={path}>{element}</RequireRole>} />
        ))}
      </Route>
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
