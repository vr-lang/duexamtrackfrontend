import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { publicApi } from '../services/api';
import {
  CATEGORY_OPTIONS,
  EXAM_TYPE_OPTIONS,
  SEMESTER_OPTIONS
} from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import DatesheetCard from '../components/DatesheetCard';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

export default function DatesheetLibraryPage() {
  useDocumentTitle('Datesheet Library');
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState([]);
  const [facets, setFacets] = useState({ sessions: [], academicYears: [], examinationTypes: [] });
  const [datesheets, setDatesheets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    courseId: searchParams.get('courseId') || '',
    semester: searchParams.get('semester') || '',
    examinationSession: searchParams.get('examinationSession') || '',
    academicYear: searchParams.get('academicYear') || '',
    studentCategory: searchParams.get('studentCategory') || '',
    examinationType: searchParams.get('examinationType') || '',
    revisedOnly: searchParams.get('revisedOnly') || '',
    page: Number(searchParams.get('page')) || 1
  });

  useEffect(() => {
    publicApi
      .getCourses()
      .then((res) => setCourses(res.courses || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    params.limit = 8;

    publicApi
      .getDatesheets(params)
      .then((res) => {
        if (!active) return;
        setDatesheets(res.datesheets || []);
        setFacets(res.facets || { sessions: [], academicYears: [], examinationTypes: [] });
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => {
        if (!active) return;
        setDatesheets([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value, page: key === 'page' ? value : 1 };
    setFilters(next);
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && !(k === 'page' && v === 1)) sp.set(k, String(v));
    });
    setSearchParams(sp);
  };

  const resetFilters = () => {
    const cleared = {
      q: '',
      courseId: '',
      semester: '',
      examinationSession: '',
      academicYear: '',
      studentCategory: '',
      examinationType: '',
      revisedOnly: '',
      page: 1
    };
    setFilters(cleared);
    setSearchParams({});
  };

  const cardTones = ['bg-white', 'bg-cream', 'bg-white', 'bg-cream'];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="neo-card neo-hero-enter mb-8 bg-neo-blue p-5 sm:p-8">
        <NeoBadge variant="yellow">PUBLISHED & VERIFIED ONLY</NeoBadge>
        <h1 className="mt-2 font-display text-[clamp(1.65rem,1.1rem+2.2vw,2.35rem)] font-bold uppercase tracking-tight">
          Official DU Datesheet Library
        </h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-black/85">
          Filter published Delhi University examination datesheets by course, semester, session,
          academic year, category (Regular / SOL / NCWEB), and examination type.
        </p>
      </div>

      {/* Filters Panel */}
      <ScrollReveal as="section" aria-label="Datesheet filters" className="neo-card mb-8 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase">
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filter Datesheets ({pagination.total})
          </h2>
          <button type="button" onClick={resetFilters} className="neo-btn bg-cream px-3 py-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="lib-q" className="mb-1 block text-xs font-extrabold uppercase">
              Search Title / Session
            </label>
            <div className="relative">
              <input
                id="lib-q"
                type="search"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="Search datesheets..."
                className="neo-input pr-9"
              />
              <Search
                className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-black/60"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lib-course" className="mb-1 block text-xs font-extrabold uppercase">
              Course
            </label>
            <select
              id="lib-course"
              value={filters.courseId}
              onChange={(e) => updateFilter('courseId', e.target.value)}
              className="neo-input"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.courseName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lib-semester" className="mb-1 block text-xs font-extrabold uppercase">
              Semester
            </label>
            <select
              id="lib-semester"
              value={filters.semester}
              onChange={(e) => updateFilter('semester', e.target.value)}
              className="neo-input"
            >
              <option value="">All Semesters</option>
              {SEMESTER_OPTIONS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lib-session" className="mb-1 block text-xs font-extrabold uppercase">
              Examination Session
            </label>
            <select
              id="lib-session"
              value={filters.examinationSession}
              onChange={(e) => updateFilter('examinationSession', e.target.value)}
              className="neo-input"
            >
              <option value="">All Sessions</option>
              {facets.sessions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lib-year" className="mb-1 block text-xs font-extrabold uppercase">
              Academic Year
            </label>
            <select
              id="lib-year"
              value={filters.academicYear}
              onChange={(e) => updateFilter('academicYear', e.target.value)}
              className="neo-input"
            >
              <option value="">All Years</option>
              {facets.academicYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lib-category" className="mb-1 block text-xs font-extrabold uppercase">
              Regular / SOL / NCWEB
            </label>
            <select
              id="lib-category"
              value={filters.studentCategory}
              onChange={(e) => updateFilter('studentCategory', e.target.value)}
              className="neo-input"
            >
              <option value="">All Categories</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lib-type" className="mb-1 block text-xs font-extrabold uppercase">
              Examination Type
            </label>
            <select
              id="lib-type"
              value={filters.examinationType}
              onChange={(e) => updateFilter('examinationType', e.target.value)}
              className="neo-input"
            >
              <option value="">All Types</option>
              {Array.from(new Set([...EXAM_TYPE_OPTIONS, ...facets.examinationTypes])).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 border-[3px] border-black bg-cream px-3.5 py-2 text-xs font-bold uppercase">
              <input
                type="checkbox"
                checked={filters.revisedOnly === 'true'}
                onChange={(e) => updateFilter('revisedOnly', e.target.checked ? 'true' : '')}
                className="h-4 w-4 accent-black"
              />
              <span>Revised Datesheets Only</span>
            </label>
          </div>
        </div>
      </ScrollReveal>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="neo-card h-64 animate-pulse bg-white p-6" />
          ))}
        </div>
      ) : datesheets.length === 0 ? (
        <ScrollReveal className="neo-card bg-white p-8 text-center sm:p-10">
          <h2 className="font-display text-2xl font-bold uppercase">No Matching Datesheets</h2>
          <p className="mt-2 text-sm font-medium text-black/75">
            No published datesheets match your active filters. Try clearing one or more filters.
          </p>
          <button type="button" onClick={resetFilters} className="neo-btn mt-5 bg-neo-yellow text-xs">
            Show All Published Datesheets
          </button>
        </ScrollReveal>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {datesheets.map((ds, idx) => (
              <ScrollReveal
                key={ds._id}
                variant={idx % 2 === 0 ? 'left' : 'right'}
                delay={(idx % 2) * 55}
                className="flex"
              >
                <DatesheetCard
                  datesheet={ds}
                  accentClass={`w-full ${cardTones[idx % cardTones.length]}`}
                />
              </ScrollReveal>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateFilter('page', pagination.page - 1)}
                className="neo-btn bg-white text-xs"
              >
                Previous
              </button>
              <span className="border-2 border-black bg-neo-yellow px-4 py-2 font-display text-xs font-bold uppercase">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateFilter('page', pagination.page + 1)}
                className="neo-btn bg-white text-xs"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
