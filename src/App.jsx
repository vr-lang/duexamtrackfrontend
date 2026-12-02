import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './hooks/useAdminAuth';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/HomePage';

const AdmitCardUploadPage = lazy(() => import('./pages/AdmitCardUploadPage'));
const AdmitCardVerificationPage = lazy(() => import('./pages/AdmitCardVerificationPage'));
const PersonalizedTimetablePage = lazy(() => import('./pages/PersonalizedTimetablePage'));
const DatesheetLibraryPage = lazy(() => import('./pages/DatesheetLibraryPage'));
const IndividualDatesheetPage = lazy(() => import('./pages/IndividualDatesheetPage'));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage'));

const AdminRoute = lazy(() => import('./admin/AdminRoute'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminLoginPage = lazy(() => import('./admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./admin/AdminDashboardPage'));
const AdminUploadDatesheetPage = lazy(() => import('./admin/AdminUploadDatesheetPage'));
const AdminManageDatesheetsPage = lazy(() => import('./admin/AdminManageDatesheetsPage'));
const AdminManageCoursesPage = lazy(() => import('./admin/AdminManageCoursesPage'));
const AdminManageSubjectsPage = lazy(() => import('./admin/AdminManageSubjectsPage'));
const AdminSessionsPage = lazy(() => import('./admin/AdminSessionsPage'));

function RouteFallback() {
  return <div className="min-h-[50dvh]" aria-busy="true" />;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="neo-card bg-white p-8 text-center">
        <p className="inline-block border-2 border-black bg-neo-red px-3 py-1 font-mono text-xs font-bold uppercase text-white">
          404 NOT FOUND
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold uppercase">Page Not Found</h1>
        <p className="mt-2 text-sm font-medium text-black/75">
          The page you are looking for does not exist on DU Exam Tracker.
        </p>
        <Link to="/" className="neo-btn mt-6 bg-neo-yellow text-xs">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/upload" element={<AdmitCardUploadPage />} />
              <Route path="/verify" element={<AdmitCardVerificationPage />} />
              <Route path="/timetable" element={<PersonalizedTimetablePage />} />
              <Route path="/datesheets" element={<DatesheetLibraryPage />} />
              <Route path="/datesheets/:id" element={<IndividualDatesheetPage />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route path="/admin" element={<AdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="upload" element={<AdminUploadDatesheetPage />} />
                <Route path="datesheets" element={<AdminManageDatesheetsPage />} />
                <Route path="courses" element={<AdminManageCoursesPage />} />
                <Route path="subjects" element={<AdminManageSubjectsPage />} />
                <Route path="sessions" element={<AdminSessionsPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
