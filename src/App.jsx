import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './hooks/useAdminAuth';
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import AdminRoute from './admin/AdminRoute';

import HomePage from './pages/HomePage';
import AdmitCardUploadPage from './pages/AdmitCardUploadPage';
import AdmitCardVerificationPage from './pages/AdmitCardVerificationPage';
import PersonalizedTimetablePage from './pages/PersonalizedTimetablePage';
import DatesheetLibraryPage from './pages/DatesheetLibraryPage';
import IndividualDatesheetPage from './pages/IndividualDatesheetPage';
import SearchResultsPage from './pages/SearchResultsPage';

import AdminLoginPage from './admin/AdminLoginPage';
import AdminDashboardPage from './admin/AdminDashboardPage';
import AdminUploadDatesheetPage from './admin/AdminUploadDatesheetPage';
import AdminManageDatesheetsPage from './admin/AdminManageDatesheetsPage';
import AdminManageCoursesPage from './admin/AdminManageCoursesPage';
import AdminManageSubjectsPage from './admin/AdminManageSubjectsPage';
import AdminSessionsPage from './admin/AdminSessionsPage';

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
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
