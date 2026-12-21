import { lazy, Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { AppProvider, useApp } from './store/AppContext.jsx'
import { useHashRoute } from './hooks/useHashRoute.js'
import { Layout } from './components/Layout.jsx'
import { ToastViewport } from './components/ui.jsx'
import { Dashboard } from './pages/Dashboard.jsx'
import { StudyTracker } from './pages/StudyTracker.jsx'
import { LeetCodeTracker } from './pages/LeetCodeTracker.jsx'
import { RevisionQueue } from './pages/RevisionQueue.jsx'
import { Settings } from './pages/Settings.jsx'

// Charts are only needed on Analytics; keep the dashboard payload small.
const Analytics = lazy(() =>
  import('./pages/Analytics.jsx').then((module) => ({ default: module.Analytics })),
)

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-500 dark:text-zinc-400">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Loading analytics…
    </div>
  )
}

function Router() {
  const [route] = useHashRoute()
  const { toasts, dismissToast } = useApp()

  const pages = {
    dashboard: <Dashboard />,
    study: <StudyTracker />,
    leetcode: <LeetCodeTracker />,
    revise: <RevisionQueue />,
    analytics: (
      <Suspense fallback={<PageLoader />}>
        <Analytics />
      </Suspense>
    ),
    settings: <Settings />,
  }

  return (
    <>
      <Layout route={route}>{pages[route] ?? <Dashboard />}</Layout>
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  )
}
