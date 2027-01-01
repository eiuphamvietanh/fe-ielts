import type { RouteObject } from 'react-router'
import { AdminTestsPage } from '../features/admin/AdminTestsPage'
import { PreviewPage } from '../features/admin/PreviewPage'
import { RequireAdmin } from '../features/admin/RequireAdmin'
import { TestEditorPage } from '../features/admin/TestEditorPage'
import { LoginPage } from '../features/auth/LoginPage'
import { RegisterPage } from '../features/auth/RegisterPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import { AttemptPage } from '../features/attempt/AttemptPage'
import { HistoryPage } from '../features/history/HistoryPage'
import { HomePage } from '../features/home/HomePage'
import { PolicyPage } from '../features/policies/PolicyPage'
import { PracticePage } from '../features/practice/PracticePage'
import { ProfilePage } from '../features/profile/ProfilePage'
import { ResultPage } from '../features/result/ResultPage'
import { CrashPage, NotFoundPage } from './ErrorPage'
import { RootLayout } from './layout/RootLayout'

export const routes: RouteObject[] = [
  {
    errorElement: <CrashPage />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'policies/:policy', element: <PolicyPage /> },
          {
            element: <RequireAuth />,
            children: [
              { path: 'profile', element: <ProfilePage /> },
              { path: 'practice/:skill', element: <PracticePage /> },
              { path: 'attempts/:id/result', element: <ResultPage /> },
              { path: 'history', element: <HistoryPage /> },
              {
                element: <RequireAdmin />,
                children: [
                  { path: 'admin/tests', element: <AdminTestsPage /> },
                  { path: 'admin/tests/new', element: <TestEditorPage /> },
                  { path: 'admin/tests/:id', element: <TestEditorPage /> },
                ],
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        // The test screen uses the whole window, without the site header.
        element: <RequireAuth />,
        children: [
          { path: 'attempts/:id', element: <AttemptPage /> },
          {
            element: <RequireAdmin />,
            children: [{ path: 'admin/tests/:id/preview', element: <PreviewPage /> }],
          },
        ],
      },
    ],
  },
]
