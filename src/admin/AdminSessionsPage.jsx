import { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../services/api';
import { EXAM_TYPE_OPTIONS, SEMESTER_OPTIONS, extractErrorMessage } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminSessionsPage() {
  useDocumentTitle('Examination Sessions');

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    sessionName: '',
    academicYear: '2025-2026',
    semester: 'Semester IV',
    examinationType: 'Theory',
    status: 'published'
  });

  const loadSessions = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSessions();
      setSessions(res.sessions || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load examination sessions.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (editingId) {
        await adminApi.updateSession(editingId, form);
        setNotice(`Session "${form.sessionName}" updated.`);
      } else {
        await adminApi.createSession(form);
        setNotice(`Session "${form.sessionName}" created.`);
      }
      setEditingId(null);
      setForm({
        sessionName: '',
        academicYear: '2025-2026',
        semester: 'Semester IV',
        examinationType: 'Theory',
        status: 'published'
      });
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save examination session.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteSession(deleteTarget._id);
      setNotice(`Deleted session "${deleteTarget.sessionName}".`);
      setDeleteTarget(null);
      loadSessions();
    } catch (err) {
      setDeleteTarget(null);
      setError(extractErrorMessage(err, 'Failed to delete session.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="neo-card bg-neo-pink p-6">
        <NeoBadge variant="yellow">TERM CONFIGURATION</NeoBadge>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase">
          Manage Examination Sessions
        </h1>
      </div>

      {error && (
        <div role="alert" className="border-[3px] border-black bg-neo-red p-4 text-xs font-bold text-white">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="border-[3px] border-black bg-neo-green p-4 text-xs font-bold text-black">
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="neo-card bg-white p-6">
        <h2 className="mb-4 font-display text-lg font-bold uppercase">
          {editingId ? 'Edit Examination Session' : 'Create Examination Session'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="sess-name" className="mb-1 block text-xs font-extrabold uppercase">
              Session Name *
            </label>
            <input
              id="sess-name"
              type="text"
              required
              value={form.sessionName}
              onChange={(e) => setForm((p) => ({ ...p, sessionName: e.target.value }))}
              placeholder="May-June 2026"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="sess-year" className="mb-1 block text-xs font-extrabold uppercase">
              Academic Year *
            </label>
            <input
              id="sess-year"
              type="text"
              required
              value={form.academicYear}
              onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
              placeholder="2025-2026"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="sess-sem" className="mb-1 block text-xs font-extrabold uppercase">
              Semester *
            </label>
            <select
              id="sess-sem"
              value={form.semester}
              onChange={(e) => setForm((p) => ({ ...p, semester: e.target.value }))}
              className="neo-input"
            >
              <option value="All Semesters">All Semesters</option>
              {SEMESTER_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sess-type" className="mb-1 block text-xs font-extrabold uppercase">
              Exam Category *
            </label>
            <select
              id="sess-type"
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

          <div>
            <label htmlFor="sess-status" className="mb-1 block text-xs font-extrabold uppercase">
              Publication Status
            </label>
            <select
              id="sess-status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="neo-input"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="neo-btn bg-white text-xs"
            >
              Cancel
            </button>
          )}
          <button type="submit" className="neo-btn bg-neo-yellow text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Update Session' : 'Create Session'}
          </button>
        </div>
      </form>

      <div className="neo-table-wrap border-[3px] border-black bg-white shadow-neo">
        <table className="neo-responsive-table w-full min-w-[680px] border-collapse text-left text-xs">
          <thead className="border-b-[3px] border-black bg-neo-yellow">
            <tr className="font-display uppercase">
              <th className="border-r-2 border-black px-4 py-3">Session Name</th>
              <th className="border-r-2 border-black px-4 py-3">Academic Year</th>
              <th className="border-r-2 border-black px-4 py-3">Semester</th>
              <th className="border-r-2 border-black px-4 py-3">Category</th>
              <th className="border-r-2 border-black px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center font-bold">
                  Loading sessions...
                </td>
              </tr>
            ) : sessions.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center font-bold">
                  No examination sessions created yet.
                </td>
              </tr>
            ) : (
              sessions.map((s, idx) => (
                <tr
                  key={s._id}
                  className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-cream'
                  }`}
                >
                  <td data-label="Session" className="border-r-2 border-black px-4 py-3 font-display text-sm font-bold">
                    {s.sessionName}
                  </td>
                  <td data-label="Year" className="border-r-2 border-black px-4 py-3 font-mono font-bold">
                    {s.academicYear}
                  </td>
                  <td data-label="Semester" className="border-r-2 border-black px-4 py-3 font-semibold">{s.semester}</td>
                  <td data-label="Category" className="border-r-2 border-black px-4 py-3 font-semibold">
                    {s.examinationType}
                  </td>
                  <td data-label="Status" className="border-r-2 border-black px-4 py-3">
                    <NeoBadge
                      variant={
                        s.status === 'published'
                          ? 'green'
                          : s.status === 'draft'
                          ? 'yellow'
                          : 'cream'
                      }
                    >
                      {s.status}
                    </NeoBadge>
                  </td>
                  <td data-label="Actions" className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(s._id);
                          setForm({
                            sessionName: s.sessionName,
                            academicYear: s.academicYear,
                            semester: s.semester,
                            examinationType: s.examinationType,
                            status: s.status
                          });
                        }}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-yellow px-2.5 py-1 font-bold uppercase"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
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
        title="Delete Examination Session?"
        message={`Remove session "${deleteTarget?.sessionName} (${deleteTarget?.academicYear})"?`}
        confirmLabel="Delete Session"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
