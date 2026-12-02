import { Navigate, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../hooks/useAdminAuth';

export default function AdminRoute() {
  const { admin, loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="bg-grid-paper flex min-h-screen items-center justify-center p-6">
        <div className="neo-card bg-neo-yellow px-8 py-5 font-display text-lg font-bold uppercase">
          Verifying Admin Session...
        </div>
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
