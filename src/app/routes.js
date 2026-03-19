import { createBrowserRouter } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { LandingPageWrapper } from './pages/LandingPageWrapper';
import { ClientPortalWrapper } from './pages/ClientPortalWrapper';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { WorkerOnboardingPage } from './pages/WorkerOnboardingPage';
import { BrowsePage } from './pages/BrowsePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AssistantPage } from './pages/AssistantPage';
import { CreateJobPage } from './pages/CreateJobPage';
import { SelectWorkerPage } from './pages/SelectWorkerPage';
import { VideoCallTestPage } from './pages/VideoCallTestPage';
import { CallPage } from './pages/CallPage';

// Worker Dashboard imports
import { WorkerDashboardLayout } from './components/worker/WorkerDashboardLayout';
import { WorkerDashboard } from './pages/worker/WorkerDashboard';
import { WorkerAvailableJobs } from './pages/worker/WorkerAvailableJobs';
import { WorkerHistory } from './pages/worker/WorkerHistory';
import { WorkerLeaderboard } from './pages/worker/WorkerLeaderboard';
import { WorkerProfile } from './pages/worker/WorkerProfile';
import { WorkerNotifications } from './pages/worker/WorkerNotifications';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: LandingPageWrapper },
      { path: 'client', Component: ClientPortalWrapper },
      {
        path: 'worker',
        Component: WorkerDashboardLayout,
        children: [
          { index: true, Component: WorkerDashboard },
          { path: 'available', Component: WorkerAvailableJobs },
          { path: 'history', Component: WorkerHistory },
          { path: 'leaderboard', Component: WorkerLeaderboard },
          { path: 'profile', Component: WorkerProfile },
          { path: 'notifications', Component: WorkerNotifications },
        ],
      },
      { path: 'browse', Component: BrowsePage },
      { path: 'leaderboard', Component: LeaderboardPage },
      { path: 'assistant', Component: AssistantPage },
      { path: 'create-job', Component: CreateJobPage },
      { path: 'select-worker/:jobId', Component: SelectWorkerPage },
    ],
  },
  // Auth pages (outside RootLayout so they have their own full-page layout)
  { path: '/login', Component: LoginPage },
  { path: '/signup', Component: SignupPage },
  { path: '/worker-onboarding', Component: WorkerOnboardingPage },
  { path: '/video-test', Component: VideoCallTestPage },
  { path: '/call/:jobId', Component: CallPage },
]);
