import type { RouteObject } from 'react-router'
import { AdminDeckPage } from '../features/admin-vocabulary/AdminDeckPage'
import { AdminDecksPage } from '../features/admin-vocabulary/AdminDecksPage'
import { AdminWordPage } from '../features/admin-vocabulary/AdminWordPage'
import { AdminWordsPage } from '../features/admin-vocabulary/AdminWordsPage'
import { ImportPage } from '../features/admin-vocabulary/ImportPage'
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
import { DeckPage } from '../features/vocabulary/DeckPage'
import { MyWordsPage } from '../features/vocabulary/MyWordsPage'
import { ReviewPage } from '../features/vocabulary/ReviewPage'
import { SearchPage } from '../features/vocabulary/SearchPage'
import { VocabularyPage } from '../features/vocabulary/VocabularyPage'
import { WordPage } from '../features/vocabulary/WordPage'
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
              { path: 'vocabulary', element: <VocabularyPage /> },
              { path: 'vocabulary/decks/:id', element: <DeckPage /> },
              { path: 'vocabulary/search', element: <SearchPage /> },
              { path: 'vocabulary/words/:id', element: <WordPage /> },
              { path: 'vocabulary/review', element: <ReviewPage /> },
              { path: 'vocabulary/mine', element: <MyWordsPage /> },
              {
                element: <RequireAdmin area="vocabulary" />,
                children: [
                  { path: 'admin/words', element: <AdminWordsPage /> },
                  { path: 'admin/words/new', element: <AdminWordPage /> },
                  { path: 'admin/words/import', element: <ImportPage /> },
                  { path: 'admin/words/:id', element: <AdminWordPage /> },
                  { path: 'admin/decks', element: <AdminDecksPage /> },
                  { path: 'admin/decks/:id', element: <AdminDeckPage /> },
                ],
              },
              {
                element: <RequireAdmin area="tests" />,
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
            element: <RequireAdmin area="tests" />,
            children: [{ path: 'admin/tests/:id/preview', element: <PreviewPage /> }],
          },
        ],
      },
    ],
  },
]
