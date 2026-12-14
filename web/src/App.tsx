import { lazy } from 'react'
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { ModuleGate } from './routes/ModuleGate'
import { RequireSupabase } from './routes/RequireSupabase'
import { RoleRoute } from './routes/RoleRoute'

const HomePage = lazy(() => import('./pages/public/HomePage'))
const AccountPage = lazy(() => import('./pages/account/AccountPage'))
const ForgotPasswordPage = lazy(
  () => import('./pages/auth/ForgotPasswordPage'),
)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))
const StudentLayout = lazy(() => import('./layouts/StudentLayout'))
const TeacherLayout = lazy(() => import('./layouts/TeacherLayout'))
const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const StudentDashboardPage = lazy(
  () => import('./pages/dashboard/StudentDashboardPage'),
)
const TeacherDashboardPage = lazy(
  () => import('./pages/dashboard/TeacherDashboardPage'),
)
const AdminDashboardPage = lazy(
  () => import('./pages/dashboard/AdminDashboardPage'),
)
const AdminAuditPage = lazy(
  () => import('./pages/dashboard/AdminAuditPage'),
)
const ForbiddenPage = lazy(() => import('./pages/ForbiddenPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const ModulesHubPage = lazy(() => import('./pages/modules/ModulesHubPage'))
const AnnouncementsPage = lazy(
  () => import('./pages/modules/AnnouncementsPage'),
)
const StructurePage = lazy(() => import('./pages/modules/StructurePage'))
const DocumentsPage = lazy(() => import('./pages/modules/DocumentsPage'))
const TimetablePage = lazy(() => import('./pages/modules/TimetablePage'))
const ResourcesPage = lazy(() => import('./pages/modules/ResourcesPage'))
const SubjectWorkspacePage = lazy(
  () => import('./pages/modules/SubjectWorkspacePage'),
)
const SubjectOverviewPage = lazy(
  () => import('./pages/modules/SubjectOverviewPage'),
)
const NotesPage = lazy(() => import('./pages/modules/NotesPage'))
const FlashcardsPage = lazy(() => import('./pages/modules/FlashcardsPage'))
const CalendarPage = lazy(() => import('./pages/modules/CalendarPage'))
const ServicesPage = lazy(() => import('./pages/modules/ServicesPage'))
const ResultsPage = lazy(() => import('./pages/modules/ResultsPage'))
const ExamsPage = lazy(() => import('./pages/modules/ExamsPage'))
const LostFoundPage = lazy(() => import('./pages/modules/LostFoundPage'))
const InternshipsPage = lazy(() => import('./pages/modules/InternshipsPage'))
const ClubsPage = lazy(() => import('./pages/modules/ClubsPage'))
const CampusMapPage = lazy(() => import('./pages/modules/CampusMapPage'))
const AssistantPage = lazy(() => import('./pages/modules/AssistantPage'))
const StudyPlannerPage = lazy(
  () => import('./pages/modules/StudyPlannerPage'),
)
const CommunityPage = lazy(() => import('./pages/modules/CommunityPage'))
const GroupPage = lazy(() => import('./pages/modules/GroupPage'))
const ModerationPage = lazy(() => import('./pages/modules/ModerationPage'))
const MessagesPage = lazy(() => import('./pages/modules/MessagesPage'))
const DirectoryPage = lazy(() => import('./pages/modules/DirectoryPage'))
const ProfilePage = lazy(() => import('./pages/modules/ProfilePage'))
const NotificationsPage = lazy(
  () => import('./pages/modules/NotificationsPage'),
)
const FavouritesPage = lazy(() => import('./pages/modules/FavouritesPage'))
const GlobalSearchPage = lazy(
  () => import('./pages/modules/GlobalSearchPage'),
)
const PublicAnnouncementsPage = lazy(
  () => import('./features/announcements/pages/PublicAnnouncementsPage'),
)
const TeacherAnnouncementsPage = lazy(
  () => import('./features/announcements/pages/TeacherAnnouncementsPage'),
)
const AdminAnnouncementsPage = lazy(
  () => import('./features/announcements/pages/AdminAnnouncementsPage'),
)

function App() {
  // Demo APK (Capacitor shell, demo only): the app is served from local
  // files with no server, so a reload on a deep route would 404 under
  // BrowserRouter. HashRouter keeps navigation working there. The web
  // build (VITE_DEMO_APK unset) keeps BrowserRouter and its URLs.
  const Router =
    import.meta.env.VITE_DEMO_APK === 'true' ? HashRouter : BrowserRouter
  return (
    <Router>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />

          {/* Module routes: demo pages only inside explicit Demo
              Mode; secret-key / unconfigured production shows the
              configuration page instead of fictional data. */}
          <Route element={<ModuleGate />}>
            <Route path="annonces" element={<PublicAnnouncementsPage />} />

            <Route path="modules" element={<ModulesHubPage />} />
            <Route path="cours" element={<ResourcesPage coursesView />} />
            <Route path="matieres" element={<SubjectOverviewPage />} />
            <Route
              path="cours/:subjectId"
              element={<SubjectWorkspacePage />}
            />
            <Route path="modules/notes" element={<NotesPage />} />
            <Route path="modules/flashcards" element={<FlashcardsPage />} />
            <Route path="modules/calendrier" element={<CalendarPage />} />
            <Route path="modules/services" element={<ServicesPage />} />
            <Route path="modules/announcements" element={<AnnouncementsPage />} />
            <Route path="modules/structure" element={<StructurePage />} />
            <Route path="modules/documents" element={<DocumentsPage />} />
            <Route path="modules/timetable" element={<TimetablePage />} />
            <Route path="modules/resources" element={<ResourcesPage />} />
            {/*
              Results is guarded (D10): grades are personal data. A
              visitor is sent to /auth/login; the page itself then
              confines each role to what the session allows — a student
              sees only their own published results, never a picker of
              other students. No role switcher exists on the page.
            */}
            <Route element={<ProtectedRoute />}>
              <Route path="modules/results" element={<ResultsPage />} />
            </Route>
            <Route path="modules/exams" element={<ExamsPage />} />
            <Route path="modules/lost-found" element={<LostFoundPage />} />
            <Route path="modules/internships" element={<InternshipsPage />} />
            <Route path="modules/clubs" element={<ClubsPage />} />
            <Route path="modules/map" element={<CampusMapPage />} />
            <Route path="modules/assistant" element={<AssistantPage />} />
            <Route path="modules/planner" element={<StudyPlannerPage />} />
            <Route path="modules/community" element={<CommunityPage />} />
            <Route
              path="modules/community/groupes/:id"
              element={<GroupPage />}
            />
            <Route path="modules/messages" element={<MessagesPage />} />
            {/* Lot 3 (L3.4): demo directory + public profiles. Visitor
                access is fine — privacy settings gate what is shown. */}
            <Route path="modules/annuaire" element={<DirectoryPage />} />
            <Route path="profils/:id" element={<ProfilePage />} />
            <Route
              path="modules/notifications"
              element={<NotificationsPage />}
            />
            <Route path="modules/favoris" element={<FavouritesPage />} />
            <Route path="recherche" element={<GlobalSearchPage />} />
          </Route>

          {/*
            Login stays outside RequireSupabase: in Demo Mode the page
            offers the clearly labelled demo login instead of the real
            form; otherwise it shows the real form (or the configuration
            error page when Supabase is not configured). Register /
            password reset genuinely need Supabase and stay behind the
            gate.
          */}
          <Route path="auth/login" element={<LoginPage />} />

          <Route element={<RequireSupabase />}>
            <Route path="auth/register" element={<RegisterPage />} />
            <Route
              path="auth/forgot-password"
              element={<ForgotPasswordPage />}
            />
            <Route
              path="auth/reset-password"
              element={<ResetPasswordPage />}
            />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="compte" element={<AccountPage />} />
          </Route>

          {/*
            Role spaces sit outside ProtectedRoute on purpose: RoleRoute
            itself accepts either a real Supabase session or a demo
            session (Demo Mode only) and refuses a wrong role. /compte
            stays behind ProtectedRoute because it needs a profile
            (real, or the mock profile in Demo Mode).
          */}
          <Route element={<RoleRoute allow="student" />}>
            <Route element={<StudentLayout />}>
              <Route
                path="espace/etudiant"
                element={<StudentDashboardPage />}
              />
              {/* Canonical notifications live at /modules/notifications
                  (the nav target); keep this legacy path as a redirect
                  instead of a second, unlinked copy of the page. */}
              <Route
                path="espace/etudiant/notifications"
                element={<Navigate to="/modules/notifications" replace />}
              />
            </Route>
          </Route>

          <Route element={<RoleRoute allow="teacher" />}>
            <Route element={<TeacherLayout />}>
              <Route
                path="espace/enseignant"
                element={<TeacherDashboardPage />}
              />
              <Route
                path="espace/enseignant/annonces"
                element={<TeacherAnnouncementsPage />}
              />
            </Route>
          </Route>

          <Route element={<RoleRoute allow="admin" />}>
            <Route element={<AdminLayout />}>
              <Route
                path="espace/administration"
                element={<AdminDashboardPage />}
              />
              <Route
                path="espace/administration/annonces"
                element={<AdminAnnouncementsPage />}
              />
              <Route
                path="espace/administration/moderation"
                element={<ModerationPage />}
              />
              <Route
                path="espace/administration/audit"
                element={<AdminAuditPage />}
              />
            </Route>
          </Route>

          <Route path="acces-refuse" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
