import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { Placeholder } from './components/Placeholder'
import { ToastProvider } from './components/ToastProvider'
import { DashboardPage } from './features/analytics/DashboardPage'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { CompetitionFormPage } from './features/competitions/CompetitionFormPage'
import { CompetitionsPage } from './features/competitions/CompetitionsPage'
import { GoalsPage } from './features/goals/GoalsPage'
import { LibraryPage } from './features/materials/LibraryPage'
import { ProfilePage } from './features/profile/ProfilePage'
import { SessionFormPage } from './features/sessions/SessionFormPage'
import { TrainingPage } from './features/sessions/TrainingPage'
import { texts } from './texts'

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="training" element={<TrainingPage />} />
              <Route path="training/new" element={<SessionFormPage />} />
              <Route path="training/:id" element={<SessionFormPage />} />
              <Route path="competitions" element={<CompetitionsPage />} />
              <Route path="competitions/new" element={<CompetitionFormPage />} />
              <Route path="competitions/:id" element={<CompetitionFormPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="library" element={<LibraryPage />} />
              <Route path="body" element={<Placeholder title={texts.nav.body} />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}
