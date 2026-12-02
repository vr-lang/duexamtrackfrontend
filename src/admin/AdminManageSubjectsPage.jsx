import { useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { adminApi } from '../services/api';
import { EXAM_TYPE_OPTIONS, SEMESTER_OPTIONS, extractErrorMessage } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminManageSubjectsPage() {
  useDocumentTitle('Manage Subjects');

  const [subjects, setSubjects] = useState([]);
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [filters, setFilters] = useState({ q: '', courseId: '', semester: '', page: 1 });
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    subjectName: '',
    paperCode: '',
    courseId: '',
    semester: 'Semester IV',
    examinationType: 'Theory',
    status: 'active'
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    adminApi
      .getCourses()
      .then((res) => {
        const list = res.courses || [];
        setCourses(list);
        if (list.length > 0) {
          setForm((p) => (p.courseId ? p : { ...p, courseId: list[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const params = { limit: 20 };
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await adminApi.getSubjects(params);
      setSubjects(res.subjects || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load subjects.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, [filters]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingId) {
        await adminApi.updateSubject(editingId, form);
        setNotice(`Subject "${form.paperCode}" updated.`);
      } else {
        await adminApi.createSubject(form);
        setNotice(`Subject "${form.paperCode}" added.`);
      }
      setEditingId(null);
      setForm((p) => ({ ...p, subjectName: '', paperCode: '' }));
      loadSubjects();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save subject.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteSubject(deleteTarget._id);
      setNotice(`Deleted subject "${deleteTarget.paperCode}".`);
      setDeleteTarget(null);
      loadSubjects();
    } catch (err) {
      setDeleteTarget(null);
      setError(extractErrorMessage(err, 'Failed to delete subject.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="neo-card bg-neo-green p-6">
        <NeoBadge variant="black">PAPER CODE CATALOG</NeoBadge>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase">
          Manage Subjects & Paper Codes ({pagination.total})
        </h1>
      </div>

      {error && (
        <div role="alert" className="border-[3px] border-black bg-neo-red p-4 text-xs font-bold text-white">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="border-[3px] border-black bg-neo-yellow p-4 text-xs font-bold text-black">
          {notice}
        </div>
      )}

      {/* Add / Edit Subject */}
      <form onSubmit={handleSubmit} className="neo-card bg-white p-6">
        <h2 className="mb-4 font-display text-lg font-bold uppercase">
          {editingId ? 'Edit Subject' : 'Add Subject & Paper Code'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="sub-code" className="mb-1 block text-xs font-extrabold uppercase">
              Paper Code *
            </label>
            <input
              id="sub-code"
              type="text"
              required
              value={form.paperCode}
              onChange={(e) => setForm((p) => ({ ...p, paperCode: e.target.value.toUpperCase() }))}
              placeholder="2412082401"
              className="neo-input font-mono uppercase"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="sub-name" className="mb-1 block text-xs font-extrabold uppercase">
              Subject Name *
            </label>
            <input
              id="sub-name"
              type="text"
              required
              value={form.subjectName}
              onChange={(e) => setForm((p) => ({ ...p, subjectName: e.target.value }))}
              placeholder="Cost Accounting"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="sub-course" className="mb-1 block text-xs font-extrabold uppercase">
              Course *
            </label>
            <select
              id="sub-course"
              required
              value={form.courseId}
              onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))}
              className="neo-input"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.courseName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sub-sem" className="mb-1 block text-xs font-extrabold uppercase">
              Semester *
            </label>
            <select
              id="sub-sem"
              value={form.semester}
              onChange={(e) => setForm((p) => ({ ...p, semester: e.target.value }))}
              className="neo-input"
            >
              {SEMESTER_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sub-type" className="mb-1 block text-xs font-extrabold uppercase">
              Exam Type
            </label>
            <select
              id="sub-type"
              value={form.examinationType}
              onChange={(e) => setForm((p) => ({ ...p, examinationType: e.target.value }))}
              className="neo-input"
            >
              {EXAM_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm((p) => ({ ...p, subjectName: '', paperCode: '' }));
              }}
              className="neo-btn bg-white text-xs"
            >
              Cancel
            </button>
          )}
          <button type="submit" className="neo-btn bg-neo-yellow text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Update Subject' : 'Add Subject'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="neo-card grid grid-cols-1 gap-3 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <label htmlFor="sub-filter-q" className="visually-hidden">
            Search subjects
          </label>
          <input
            id="sub-filter-q"
            type="search"
            value={filters.q}
            onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value, page: 1 }))}
            placeholder="Search by paper code or subject name..."
            className="neo-input pr-9"
          />
          <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-black/60" aria-hidden="true" />
        </div>
        <select
          aria-label="Filter subjects by course"
          value={filters.courseId}
          onChange={(e) => setFilters((p) => ({ ...p, courseId: e.target.value, page: 1 }))}
          className="neo-input"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.courseName}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter subjects by semester"
          value={filters.semester}
          onChange={(e) => setFilters((p) => ({ ...p, semester: e.target.value, page: 1 }))}
          className="neo-input"
        >
          <option value="">All Semesters</option>
          {SEMESTER_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="neo-table-wrap border-[3px] border-black bg-white shadow-neo">
        <table className="neo-responsive-table w-full min-w-[720px] border-collapse text-left text-xs">
          <thead className="border-b-[3px] border-black bg-neo-blue">
            <tr className="font-display uppercase">
              <th className="border-r-2 border-black px-4 py-3">Paper Code</th>
              <th className="border-r-2 border-black px-4 py-3">Subject Name</th>
              <th className="border-r-2 border-black px-4 py-3">Course</th>
              <th className="border-r-2 border-black px-4 py-3">Semester</th>
              <th className="border-r-2 border-black px-4 py-3">Type</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center font-bold">
                  Loading subjects...
                </td>
              </tr>
            ) : subjects.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center font-bold">
                  No subjects found.
                </td>
              </tr>
            ) : (
              subjects.map((sub, idx) => (
                <tr
                  key={sub._id}
                  className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-cream'
                  }`}
                >
                  <td data-label="Paper Code" className="border-r-2 border-black px-4 py-2.5 font-mono font-bold">
                    {sub.paperCode}
                  </td>
                  <td data-label="Subject Name" className="border-r-2 border-black px-4 py-2.5 font-bold">
                    {sub.subjectName}
                  </td>
                  <td data-label="Course" className="border-r-2 border-black px-4 py-2.5 font-semibold">
                    {sub.courseId?.courseName || '—'}
                  </td>
                  <td data-label="Semester" className="border-r-2 border-black px-4 py-2.5">{sub.semester}</td>
                  <td data-label="Type" className="border-r-2 border-black px-4 py-2.5">{sub.examinationType}</td>
                  <td data-label="Actions" className="px-4 py-2.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(sub._id);
                          setForm({
                            subjectName: sub.subjectName,
                            paperCode: sub.paperCode,
                            courseId: sub.courseId?._id || sub.courseId,
                            semester: sub.semester,
                            examinationType: sub.examinationType,
                            status: sub.status
                          });
                        }}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-yellow px-2.5 py-1 font-bold uppercase"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sub)}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-red px-2.5 py-1 font-bold uppercase text-white"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Subject?"
        message={`Delete subject "${deleteTarget?.paperCode} — ${deleteTarget?.subjectName}" from the catalog?`}
        confirmLabel="Delete Subject"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
