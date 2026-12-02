import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, Search, Upload, X } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import InteractiveGridBackground from '../components/InteractiveGridBackground';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/upload', label: 'Upload Admit Card' },
  { to: '/datesheets', label: 'Datesheet Library' },
  { to: '/search', label: 'Search' }
];

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="bg-grid-paper flex min-h-[100dvh] flex-col text-black">
      <InteractiveGridBackground />

      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 border-[3px] border-black bg-neo-yellow px-4 py-2 font-display text-sm font-bold uppercase shadow-neo-sm"
      >
        Skip to main content
      </a>

      <header className="no-print sticky top-0 z-40 border-b-[3px] border-black bg-cream/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
          <Link to="/" className="min-w-0 shrink-0" onClick={() => setMobileOpen(false)}>
            <BrandMark />
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3">
            <button
              type="button"
              className="neo-btn bg-white px-3 py-2 text-xs lg:hidden"
              aria-expanded={mobileOpen}
              aria-controls="primary-mobile-nav"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Menu className="h-4 w-4" aria-hidden="true" />
                  <span>Menu</span>
                </>
              )}
            </button>

            <ul className="hidden items-center gap-2 lg:flex">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `inline-flex min-h-[40px] items-center border-2 border-black px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wide transition-colors ${
                        isActive
                          ? 'bg-neo-yellow text-black shadow-neo-sm'
                          : 'bg-white text-black hover:bg-neo-blue/30'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <li className="ml-2">
                <Link to="/upload" className="neo-btn bg-neo-yellow px-4 py-2 text-xs text-black">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Get Timetable
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {mobileOpen && (
          <div
            id="primary-mobile-nav"
            className="border-t-[3px] border-black bg-cream px-4 py-4 lg:hidden"
          >
            <ul className="flex flex-col gap-2">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center justify-between border-2 border-black px-4 py-2 font-display text-sm font-bold uppercase ${
                        isActive ? 'bg-neo-yellow shadow-neo-sm' : 'bg-white'
                      }`
                    }
                  >
                    <span>{item.label}</span>
                    {item.to === '/search' && <Search className="h-4 w-4" aria-hidden="true" />}
                  </NavLink>
                </li>
              ))}
              <li className="pt-1">
                <Link
                  to="/upload"
                  onClick={() => setMobileOpen(false)}
                  className="neo-btn w-full bg-neo-yellow text-xs text-black"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Get Personalized Timetable
                </Link>
              </li>
            </ul>
          </div>
        )}

        <div className="neo-scroll-progress no-print" aria-hidden="true" />
      </header>

      <main id="main-content" className="relative z-10 flex-1">
        <Outlet />
      </main>

      <footer className="no-print relative z-10 border-t-[3px] border-black bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <BrandMark />
            <p className="mt-3 max-w-sm text-sm font-medium text-black/80">
              Built exclusively for Delhi University students to turn official DU examination
              datesheets and admit cards into verified, chronological exam schedules.
            </p>
            <p className="mt-3 inline-block border-2 border-black bg-neo-yellow px-2.5 py-1 font-display text-xs font-bold uppercase">
              YOUR EXAMS. YOUR DATES. ALL IN ONE PLACE.
            </p>
          </div>

          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider">
              Quick Navigation
            </h2>
            <ul className="mt-3 space-y-2 text-sm font-semibold">
              <li>
                <Link to="/upload" className="underline decoration-2 underline-offset-4 hover:bg-neo-yellow">
                  Upload DU Admit Card
                </Link>
              </li>
              <li>
                <Link to="/datesheets" className="underline decoration-2 underline-offset-4 hover:bg-neo-yellow">
                  Official Datesheet Library
                </Link>
              </li>
              <li>
                <Link to="/search" className="underline decoration-2 underline-offset-4 hover:bg-neo-yellow">
                  Search by Paper Code / Subject
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider">
              Privacy & Verification Notice
            </h2>
            <p className="mt-3 text-xs font-medium leading-relaxed text-black/80">
              No student account required. Uploaded admit cards are processed temporarily and
              deleted immediately after extraction. Always cross-verify critical updates against the
              original official DU PDF.
            </p>
            <div className="mt-4">
              <Link
                to="/admin/login"
                className="inline-flex items-center border-2 border-black bg-cream px-3 py-1.5 font-display text-xs font-bold uppercase hover:bg-neo-purple"
              >
                Admin Dashboard Login
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t-2 border-black bg-black px-4 py-3 text-center text-xs font-bold uppercase tracking-widest text-neo-yellow">
          DU EXAM TRACKER • DELHI UNIVERSITY EXAMINATION SCHEDULES ONLY
        </div>
      </footer>
    </div>
  );
}
