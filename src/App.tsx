import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { SensorsPage } from './pages/SensorsPage'
import { SensorDetailPage } from './pages/SensorDetailPage'
import { LearnPage } from './pages/LearnPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { QuizPage } from './pages/QuizPage'
import { FlashcardsPage } from './pages/FlashcardsPage'
import { CreatorsPage } from './pages/CreatorsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { LabTrackLayout } from './components/labtrack/LabTrackLayout'
import { LabTrackMapPage } from './pages/LabTrackMapPage'
import { LabTrackAdminPage } from './pages/LabTrackAdminPage'
import { LabTrackItemPage } from './pages/LabTrackItemPage'
import { LabTrackAuditPage } from './pages/LabTrackAuditPage'
import { LabTrackReportsPage } from './pages/LabTrackReportsPage'
import { LabTrackLabelsPage } from './pages/LabTrackLabelsPage'
import { LabTrackCounterPage } from './pages/LabTrackCounterPage'
import { StudentTakePage } from './pages/StudentTakePage'
import { LabTrackSetupPage } from './pages/LabTrackSetupPage'
import { I18nProvider } from './components/I18nProvider'
import { AuthProvider } from './components/auth/AuthProvider'
import { AuthGate, RequireAdmin, RequireProfessor, RoleHome } from './components/auth/guards'
import { SystemAdminPage } from './pages/SystemAdminPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { SimulatorLessonPage } from './pages/SimulatorLessonPage'
import { ROUTER_BASENAME } from './lib/base'

export default function App() {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <I18nProvider>
        <AuthProvider>
          <Routes>
            <Route element={<AuthGate />}>
              <Route element={<Layout />}>
                <Route index element={<RoleHome />} />
                <Route path="sensors" element={<SensorsPage />} />
                <Route path="sensors/:slug" element={<SensorDetailPage />} />
                <Route path="learn" element={<LearnPage />} />
                <Route path="learn/quiz" element={<QuizPage />} />
                <Route path="learn/flashcards" element={<FlashcardsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="projects/:id" element={<ProjectDetailPage />} />
                <Route path="simulator" element={<SimulatorPage />} />
                <Route path="simulator/:id" element={<SimulatorLessonPage />} />
                <Route path="creators" element={<CreatorsPage />} />
                <Route
                  path="admin"
                  element={
                    <RequireAdmin>
                      <SystemAdminPage />
                    </RequireAdmin>
                  }
                />
                <Route path="labtrack" element={<LabTrackLayout />}>
                  <Route index element={<LabTrackMapPage />} />
                  <Route path="map-2d" element={<LabTrackMapPage view="2d" />} />
                  <Route path="item/:id" element={<LabTrackItemPage />} />
                  <Route path="take" element={<StudentTakePage />} />
                  <Route
                    path="admin"
                    element={
                      <RequireProfessor>
                        <LabTrackAdminPage />
                      </RequireProfessor>
                    }
                  />
                  <Route
                    path="audit"
                    element={
                      <RequireProfessor>
                        <LabTrackAuditPage />
                      </RequireProfessor>
                    }
                  />
                  <Route
                    path="reports"
                    element={
                      <RequireProfessor>
                        <LabTrackReportsPage />
                      </RequireProfessor>
                    }
                  />
                  <Route
                    path="counter"
                    element={
                      <RequireProfessor>
                        <LabTrackCounterPage />
                      </RequireProfessor>
                    }
                  />
                  <Route
                    path="setup"
                    element={
                      <RequireProfessor>
                        <LabTrackSetupPage />
                      </RequireProfessor>
                    }
                  />
                  <Route
                    path="labels"
                    element={
                      <RequireProfessor>
                        <LabTrackLabelsPage />
                      </RequireProfessor>
                    }
                  />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  )
}
