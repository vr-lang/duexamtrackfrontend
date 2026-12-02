import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckSquare,
  FileSearch,
  RefreshCw,
  Search,
  Sparkles,
  Upload
} from 'lucide-react';
import { publicApi } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import DatesheetCard from '../components/DatesheetCard';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

const COURSE_CARD_PALETTE = [
  'bg-neo-yellow',
  'bg-neo-purple',
  'bg-neo-blue',
  'bg-neo-green',
  'bg-neo-pink',
  'bg-neo-red text-white',
  'bg-neo-yellow',
  'bg-neo-purple'
];

const COURSE_HOVER_PALETTE = [
  '#42B9E9',
  '#FFD426',
  '#39D58B',
  '#FFD426',
  '#B88AF5',
  '#D93226',
  '#42B9E9',
  '#FFD426'
];

export default function HomePage() {
  useDocumentTitle('Home — Never Miss An Exam Date');
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState([]);
  const [latestDatesheets, setLatestDatesheets] = useState([]);
  const [revisedDatesheets, setRevisedDatesheets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [courseRes, latestRes, revisedRes] = await Promise.all([
          publicApi.getCourses(),
          publicApi.getDatesheets({ limit: 4, sort: 'latest', includeFacets: 'false' }),
          publicApi.getDatesheets({ limit: 4, revisedOnly: 'true', sort: 'revised', includeFacets: 'false' })
        ]);
        if (!active) return;
        setCourses(courseRes.courses || []);
        setLatestDatesheets(latestRes.datesheets || []);
        setRevisedDatesheets(revisedRes.datesheets || []);
      } catch (_err) {
        // Keep clean empty states on network error
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="border-b-[3px] border-black bg-transparent py-10 sm:py-14 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="neo-hero-enter min-w-0 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <NeoBadge variant="purple">DELHI UNIVERSITY</NeoBadge>
              <NeoBadge variant="green">NO ACCOUNT REQUIRED</NeoBadge>
            </div>

            <h1 className="font-display text-[clamp(2rem,1.25rem+3.2vw,3.75rem)] font-bold uppercase leading-[1.04] tracking-tight text-black">
              NEVER MISS AN EXAM DATE.
            </h1>

            <p className="mt-4 max-w-2xl text-base font-semibold leading-relaxed text-black/85 sm:mt-5 sm:text-xl">
              Upload your DU admit card. Get your personalized examination timetable in seconds.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link to="/upload" className="neo-btn w-full bg-neo-yellow px-6 py-3.5 text-sm text-black sm:w-auto">
                <Upload className="h-5 w-5" aria-hidden="true" />
                UPLOAD ADMIT CARD
              </Link>
              <Link to="/datesheets" className="neo-btn w-full bg-white px-6 py-3.5 text-sm text-black sm:w-auto">
                <FileSearch className="h-5 w-5" aria-hidden="true" />
                EXPLORE DATESHEETS
              </Link>
            </div>

            {/* Search Examination Datesheets */}
            <form
              onSubmit={handleSearchSubmit}
              className="neo-card mt-8 flex flex-col gap-3 bg-white p-4 sm:mt-9 sm:flex-row sm:items-end"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="home-exam-search"
                  className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider"
                >
                  Search Examination Datesheets, Paper Codes, or Subjects
                </label>
                <input
                  id="home-exam-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. 2412082401, Cost Accounting, B.Com Honours..."
                  className="neo-input"
                />
              </div>
              <button type="submit" className="neo-btn w-full bg-neo-blue text-sm text-black sm:w-auto sm:shrink-0">
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </button>
            </form>
          </div>

          {/* Retro Neo-Brutalist Visual Preview Card Stack */}
          <div className="neo-hero-enter min-w-0 lg:col-span-5" style={{ '--hero-delay': '110ms' }}>
            <div className="neo-card bg-neo-purple p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-3">
                <span className="font-display text-sm font-bold uppercase">
                  INSTANT SCHEDULE PREVIEW
                </span>
                <NeoBadge variant="yellow">VERIFIED DB</NeoBadge>
              </div>

              <div className="space-y-3">
                <div
                  style={{ '--neo-hover-bg': '#42B9E9' }}
                  className="neo-card-sm neo-box-hover bg-neo-yellow p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold uppercase">
                    <span>NEXT UPCOMING EXAM</span>
                    <span className="font-mono">UPC 2412082401</span>
                  </div>
                  <p className="mt-1 font-display text-base font-bold uppercase">
                    COST ACCOUNTING
                  </p>
                  <p className="mt-1 text-xs font-bold">09:30 AM – 12:30 PM • MORNING SHIFT</p>
                </div>

                <div
                  style={{ '--neo-hover-bg': '#FFD426' }}
                  className="neo-card-sm neo-box-hover bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold uppercase">
                    <span>MATCHED PAPER</span>
                    <span className="font-mono">UPC 2412082402</span>
                  </div>
                  <p className="mt-1 font-display text-base font-bold uppercase">
                    BUSINESS MATHEMATICS
                  </p>
                  <p className="mt-1 text-xs font-semibold text-black/75">
                    Matched directly from verified DU datesheet
                  </p>
                </div>

                <div
                  style={{ '--neo-hover-bg': '#F17AB5' }}
                  className="neo-card-sm neo-box-hover bg-neo-green p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold uppercase">
                    <span>EXPORT READY</span>
                    <span>PDF + PRINT</span>
                  </div>
                  <p className="mt-1 text-xs font-bold">
                    Zero signups. Temporary admit card processing with instant auto-delete.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COURSE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <ScrollReveal className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <NeoBadge variant="blue">ADMIN-MANAGED COURSES</NeoBadge>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
              Browse by Course Category
            </h2>
          </div>
          <Link to="/datesheets" className="neo-btn bg-white text-xs">
            All Datesheets
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </ScrollReveal>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="neo-card h-36 animate-pulse bg-white p-5" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <ScrollReveal className="neo-card bg-white p-8 text-center">
            <p className="font-display text-lg font-bold uppercase">
              No active courses configured yet.
            </p>
          </ScrollReveal>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((course, idx) => {
              const cardBg = COURSE_CARD_PALETTE[idx % COURSE_CARD_PALETTE.length];
              const hoverBg = COURSE_HOVER_PALETTE[idx % COURSE_HOVER_PALETTE.length];
              const isDarkBg = cardBg.includes('text-white');
              return (
                <ScrollReveal key={course._id} variant="pop" delay={(idx % 4) * 55} className="flex">
                  <Link
                    to={`/datesheets?courseId=${course._id}`}
                    style={{ '--neo-hover-bg': hoverBg }}
                    className={`neo-card neo-box-hover group flex w-full min-w-0 flex-col justify-between p-5 ${cardBg}`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`border-2 border-black px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                            isDarkBg ? 'bg-black text-neo-yellow' : 'bg-white text-black'
                          }`}
                        >
                          {course.courseCode}
                        </span>
                        <span className="font-display text-xs font-bold uppercase">
                          {course.publishedDatesheetCount || 0} PDFs
                        </span>
                      </div>
                      <h3 className="mt-3 break-words font-display text-xl font-bold uppercase">
                        {course.courseName}
                      </h3>
                      {course.description && (
                        <p
                          className={`mt-1.5 line-clamp-2 text-xs font-medium ${
                            isDarkBg ? 'text-white/90' : 'text-black/80'
                          }`}
                        >
                          {course.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                      <span>View Datesheets</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y-[3px] border-black bg-white/85 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mb-7 sm:mb-8">
            <NeoBadge variant="pink">3-STEP WORKFLOW</NeoBadge>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
              How DU Exam Tracker Works
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <ScrollReveal variant="up" delay={0}>
              <div
                style={{ '--neo-hover-bg': '#42B9E9' }}
                className="neo-card neo-box-hover h-full bg-neo-yellow p-6"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center border-[3px] border-black bg-white shadow-neo-sm">
                  <Upload className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold uppercase">
                  1. Upload Admit Card
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed">
                  Drop your DU admit card as a PDF, JPG, or PNG. No student account or password
                  needed. Temporary files are deleted right after extraction.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="up" delay={75}>
              <div
                style={{ '--neo-hover-bg': '#39D58B' }}
                className="neo-card neo-box-hover h-full bg-neo-blue p-6"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center border-[3px] border-black bg-white shadow-neo-sm">
                  <CheckSquare className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold uppercase">
                  2. Verify Paper Codes
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed">
                  Review the extracted course, semester, subject names, and paper codes. Edit or add
                  any code before matching so nothing is missed.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="up" delay={150}>
              <div
                style={{ '--neo-hover-bg': '#FFD426' }}
                className="neo-card neo-box-hover h-full bg-neo-green p-6"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center border-[3px] border-black bg-white shadow-neo-sm">
                  <CalendarCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold uppercase">
                  3. Get Verified Timetable
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed">
                  Our backend matches exact paper codes against verified MongoDB datesheets, sorts
                  chronologically, highlights your next exam, and exports a clean PDF.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* LATEST UPLOADED DATESHEETS */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <ScrollReveal className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <NeoBadge variant="green">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              FRESHLY VERIFIED
            </NeoBadge>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
              Latest Uploaded Datesheets
            </h2>
          </div>
          <Link to="/datesheets" className="neo-btn bg-neo-yellow text-xs">
            Explore Full Library
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </ScrollReveal>

        {latestDatesheets.length === 0 ? (
          <ScrollReveal className="neo-card bg-white p-8 text-center">
            <p className="font-display text-base font-bold uppercase">
              No published datesheets available yet.
            </p>
          </ScrollReveal>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {latestDatesheets.map((ds, idx) => (
              <ScrollReveal
                key={ds._id}
                variant={idx % 2 === 0 ? 'left' : 'right'}
                delay={(idx % 2) * 60}
                className="flex"
              >
                <DatesheetCard datesheet={ds} accentClass="w-full bg-white" />
              </ScrollReveal>
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY REVISED DATESHEETS */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <ScrollReveal className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <NeoBadge variant="red">
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              UPDATED SCHEDULES
            </NeoBadge>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
              Recently Revised Datesheets
            </h2>
          </div>
          <Link to="/datesheets?revisedOnly=true" className="neo-btn bg-white text-xs">
            View All Revised
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </ScrollReveal>

        {revisedDatesheets.length === 0 ? (
          <ScrollReveal className="neo-card bg-neo-pink/30 p-8 text-center">
            <p className="font-display text-base font-bold uppercase">
              No revised datesheets right now. All published schedules are on Revision #1.
            </p>
          </ScrollReveal>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {revisedDatesheets.map((ds, idx) => (
              <ScrollReveal
                key={ds._id}
                variant={idx % 2 === 0 ? 'left' : 'right'}
                delay={(idx % 2) * 60}
                className="flex"
              >
                <DatesheetCard datesheet={ds} accentClass="w-full bg-cream" />
              </ScrollReveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
