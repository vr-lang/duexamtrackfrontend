import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, LockKeyhole, LogIn } from 'lucide-react';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { extractErrorMessage } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import BrandMark from '../components/BrandMark';
import InteractiveGridBackground from '../components/InteractiveGridBackground';
import NeoBadge from '../components/NeoBadge';

export default function AdminLoginPage() {
  useDocumentTitle('Admin Login');
  const { admin, login } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid administrator credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-grid-paper flex min-h-[100dvh] flex-col items-center justify-center px-4 py-10 sm:py-12">
      <InteractiveGridBackground />
      <div className="neo-hero-enter relative z-10 w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="neo-btn bg-white px-3.5 py-2 text-xs">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Public Site
          </Link>
          <NeoBadge variant="purple">ADMIN ONLY</NeoBadge>
        </div>

        <div className="neo-card bg-white p-6 sm:p-8">
          <div className="mb-6 border-b-[3px] border-black pb-5">
            <BrandMark />
            <h1 className="mt-4 flex items-center gap-2 font-display text-2xl font-bold uppercase">
              <LockKeyhole className="h-6 w-6" aria-hidden="true" />
              Administrator Login
            </h1>
            <p className="mt-1 text-xs font-semibold text-black/75">
              Authorized DU Exam Tracker administrators only. Students do not need an account.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 border-[3px] border-black bg-neo-red p-3 text-xs font-bold text-white">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block font-display text-xs font-bold uppercase">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@duexamtracker.in"
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block font-display text-xs font-bold uppercase">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="neo-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="neo-btn mt-2 w-full bg-neo-yellow text-sm text-black"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Signing In...' : 'Sign In to Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
