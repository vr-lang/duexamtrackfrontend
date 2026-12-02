import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import { publicApi } from '../services/api';
import { SEMESTER_OPTIONS, formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import DatesheetCard from '../components/DatesheetCard';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

export default function SearchResultsPage() {
  useDocumentTitle('Search Examination Schedules');
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [examinations, setExaminations] = useState([]);
  const [datesheets, setDatesheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    q: searchParams.get('q') || '',
    subjectName: searchParams.get('subjectName') || '',
    paperCode: searchParams.get('paperCode') || '',
    courseId: searchParams.get('courseId') || '',
    semester: searchParams.get('semester') || '',
    examinationSession: searchParams.get('examinationSession') || ''
  });

  useEffect(() => {
    Promise.all([publicApi.getCourses(), publicApi.getSessions()])
      .then(([cRes, sRes]) => {
        setCourses(cRes.courses || []);
        setSessions(sRes.sessions || []);
      })
      .catch(() => {});
  }, []);

  const executeSearch = async (queryObj) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      Object.entries(queryObj).forEach(([k, v]) => {
        if (v && String(v).trim()) params[k] = String(v).trim();
      });
      const res = await publicApi.searchExaminations(params);
      setExaminations(res.examinations || []);
      setDatesheets(res.datesheets || []);
    } catch (_err) {
      setError('Unable to perform search right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = {
      q: searchParams.get('q') || '',
      subjectName: searchParams.get('subjectName') || '',
      paperCode: searchParams.get('paperCode') || '',
      courseId: searchParams.get('courseId') || '',
      semester: searchParams.get('semester') || '',
      examinationSession: searchParams.get('examinationSession') || ''
    };
    setForm(initial);
    executeSearch(initial);
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => {
      if (v && String(v).trim()) sp.set(k, String(v).trim());
    });
    setSearchParams(sp);
  };

  const handleReset = () => {
    const empty = {
      q: '',
      subjectName: '',
      paperCode: '',
      courseId: '',
      semester: '',
      examinationSession: ''
    };
    setForm(empty);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="neo-card neo-hero-enter mb-8 bg-neo-purple p-5 sm:p-8">
        <NeoBadge variant="yellow">INSTANT LOOKUP</NeoBadge>
        <h1 className="mt-2 font-display text-[clamp(1.65rem,1.1rem+2.2vw,2.35rem)] font-bold uppercase tracking-tight">
          Search Exams & Datesheets
        </h1>
        <p className="mt-2 text-sm font-semibold text-black/85">
          Search verified Delhi University examination entries by subject name, paper code, course,
          semester, or examination session.
        </p>
      </div>

      <ScrollReveal as="form" onSubmit={handleSubmit} className="neo-card mb-8 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="search-q" className="mb-1 block text-xs font-extrabold uppercase">
              Keyword (Subject or Paper Code)
            </label>
            <input
              id="search-q"
              type="search"
              value={form.q}
              onChange={(e) => setForm((p) => ({ ...p, q: e.target.value }))}
              placeholder="e.g. Cost Accounting or 2412082401"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="search-code" className="mb-1 block text-xs font-extrabold uppercase">
              Exact / Partial Paper Code
            </label>
            <input
              id="search-code"
              type="text"
              value={form.paperCode}
              onChange={(e) => setForm((p) => ({ ...p, paperCode: e.target.value.toUpperCase() }))}
              placeholder="e.g. 2412082401"
              className="neo-input font-mono uppercase"
            />
          </div>

          <div>
            <label htmlFor="search-subject" className="mb-1 block text-xs font-extrabold uppercase">
              Subject Name
            </label>
            <input
              id="search-subject"
              type="text"
              value={form.subjectName}
              onChange={(e) => setForm((p) => ({ ...p, subjectName: e.target.value }))}
              placeholder="e.g. Business Mathematics"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="search-course" className="mb-1 block text-xs font-extrabold uppercase">
              Course
            </label>
            <select
              id="search-course"
              value={form.courseId}
              onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))}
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
            <label htmlFor="search-sem" className="mb-1 block text-xs font-extrabold uppercase">
              Semester
            </label>
            <select
              id="search-sem"
              value={form.semester}
              onChange={(e) => setForm((p) => ({ ...p, semester: e.target.value }))}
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
            <label htmlFor="search-session" className="mb-1 block text-xs font-extrabold uppercase">
              Examination Session
            </label>
            <input
              id="search-session"
              type="text"
              list="search-sessions-list"
              value={form.examinationSession}
              onChange={(e) => setForm((p) => ({ ...p, examinationSession: e.target.value }))}
              placeholder="e.g. May-June 2026"
              className="neo-input"
            />
            <datalist id="search-sessions-list">
              {Array.from(new Set(sessions.map((s) => s.sessionName))).map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={handleReset} className="neo-btn bg-cream text-xs">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
          <button type="submit" className="neo-btn bg-neo-yellow text-xs">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search Exams
          </button>
        </div>
      </ScrollReveal>

      {error && (
        <div role="alert" className="mb-6 border-[3px] border-black bg-neo-red p-4 text-white">
          <p className="font-display text-sm font-bold uppercase">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="neo-card h-64 animate-pulse bg-white p-8" />
      ) : examinations.length === 0 && datesheets.length === 0 ? (
        <div className="neo-card bg-white p-10 text-center">
          <h2 className="font-display text-2xl font-bold uppercase">No Matching Results Found</h2>
          <p className="mt-2 text-sm font-medium text-black/80">
            Try searching with a shorter paper code prefix, subject keyword, or fewer filters.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Matching Examination Papers */}
          <section>
            <h2 className="mb-3 font-display text-2xl font-bold uppercase">
              Matching Examination Papers ({examinations.length})
            </h2>
            {examinations.length === 0 ? (
              <div className="neo-card bg-white p-6 text-sm font-semibold">
                No individual paper entries matched your exact query.
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="search-results-caption"
                className="neo-table-wrap border-[3px] border-black bg-white shadow-neo"
              >
                <table className="neo-responsive-table w-full min-w-[760px] border-collapse text-left text-sm">
                  <caption id="search-results-caption" className="visually-hidden">
                    Search results for examination papers
                  </caption>
                  <thead className="border-b-[3px] border-black bg-neo-yellow">
                    <tr className="font-display text-xs font-bold uppercase">
                      <th scope="col" className="border-r-2 border-black px-4 py-3">
                        Paper Code
                      </th>
                      <th scope="col" className="border-r-2 border-black px-4 py-3">
                        Subject Name
                      </th>
                      <th scope="col" className="border-r-2 border-black px-4 py-3">
                        Course & Semester
                      </th>
                      <th scope="col" className="border-r-2 border-black px-4 py-3">
                        Exam Date & Time
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Source Datesheet
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {examinations.map((ex, idx) => (
                      <tr
                        key={ex._id}
                        className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                          idx % 2 === 0 ? 'bg-white' : 'bg-cream'
                        }`}
                      >
                        <td data-label="Paper Code" className="border-r-2 border-black px-4 py-3 font-mono font-bold">
                          {ex.paperCode}
                        </td>
                        <td data-label="Subject" className="border-r-2 border-black px-4 py-3 font-bold">
                          {ex.subjectName}
                        </td>
                        <td data-label="Course & Sem" className="border-r-2 border-black px-4 py-3 text-xs font-semibold">
                          <div>{ex.course?.courseName || '—'}</div>
                          <div className="text-black/70">
                            {ex.semester} • {ex.examinationSession}
                          </div>
                        </td>
                        <td data-label="Date & Time" className="border-r-2 border-black px-4 py-3 text-xs font-bold">
                          <div>
                            {formatDate(ex.examinationDate)} ({ex.examinationDay})
                          </div>
                          <div className="font-mono text-black/75">
                            {ex.examinationStartTime} – {ex.examinationEndTime}
                          </div>
                        </td>
                        <td data-label="Source" className="px-4 py-3 text-xs">
                          {ex.datesheet ? (
                            <Link
                              to={`/datesheets/${ex.datesheet._id}`}
                              className="font-bold underline decoration-2 underline-offset-2 hover:bg-neo-yellow"
                            >
                              {ex.datesheet.title}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Relevant Datesheets */}
          {datesheets.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl font-bold uppercase">
                Relevant Official Datesheets ({datesheets.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {datesheets.map((ds, idx) => (
                  <ScrollReveal
                    key={ds._id}
                    variant={idx % 2 === 0 ? 'left' : 'right'}
                    delay={(idx % 2) * 55}
                    className="flex"
                  >
                    <DatesheetCard datesheet={ds} accentClass="w-full bg-white" />
                  </ScrollReveal>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
