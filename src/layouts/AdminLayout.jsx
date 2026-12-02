import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarRange,
  ExternalLink,
  FileSpreadsheet,
  FileUp,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import BrandMark from '../components/BrandMark';
import InteractiveGridBackground from '../components/InteractiveGridBackground';
import { useAdminAuth } from '../hooks/useAdminAuth';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/upload', label: 'Upload Datesheet', icon: FileUp },
  { to: '/admin/datesheets', label: 'Manage Datesheets', icon: FileSpreadsheet },
  { to: '/admin/courses', label: 'Manage Courses', icon: Layers },
  { to: '/admin/subjects', label: 'Manage Subjects', icon: BookOpen },
  { to: '/admin/sessions', label: 'Examination Sessions', icon: CalendarRange }
];

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="bg-grid-paper min-h-[100dvh] text-black lg:flex">
      <InteractiveGridBackground />

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex flex-col border-b-[3px] border-black bg-cream/95 backdrop-blur-sm lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/admin/dashboard">
            <BrandMark compact />
          </Link>
          <button
            type="button"
            className="neo-btn bg-neo-yellow px-3 py-2 text-xs"
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar-nav"
            onClick={() => setSidebarOpen((p) => !p)}
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>{sidebarOpen ? 'Close' : 'Admin Menu'}</span>
          </button>
        </div>
        <div className="neo-scroll-progress no-print" aria-hidden="true" />
      </header>

      {/* Sidebar */}
      <aside
        id="admin-sidebar-nav"
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } relative z-20 w-full shrink-0 border-b-[3px] border-black bg-white p-5 lg:block lg:w-72 lg:border-b-0 lg:border-r-[3px]`}
      >
        <div className="hidden lg:block">
          <Link to="/admin/dashboard">
            <BrandMark />
          </Link>
        </div>

        <div className="mt-4 border-2 border-black bg-neo-purple p-3 shadow-neo-sm lg:mt-6">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-black/80">
            Signed In Admin
          </p>
          <p className="truncate font-mono text-xs font-bold text-black">{admin?.email}</p>
        </div>

        <nav aria-label="Admin navigation" className="mt-6">
          <ul className="space-y-2">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-3 border-2 border-black px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wide transition-colors ${
                        isActive
                          ? 'bg-neo-yellow text-black shadow-neo-sm'
                          : 'bg-cream text-black hover:bg-neo-blue/25'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" strokeWidth={2.5} />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-8 space-y-2 border-t-2 border-black pt-5">
          <Link
            to="/"
            className="neo-btn w-full bg-cream text-xs text-black"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="neo-btn w-full bg-neo-red text-xs text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main admin workspace */}
      <main id="admin-main" className="relative z-10 min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
