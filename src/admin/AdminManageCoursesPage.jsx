import { useEffect, useState } from 'react';
import { Edit3, Plus, Power, Trash2 } from 'lucide-react';
import { adminApi } from '../services/api';
import { ACCENT_SWATCHES, extractErrorMessage } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import ScrollReveal from '../components/ScrollReveal';

export default function AdminManageCoursesPage() {
  useDocumentTitle('Manage Courses');

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    courseName: '',
    courseCode: '',
    description: '',
    categoryGroup: 'Undergraduate',
    accentColor: '#FFD426',
    status: 'active'
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCourses();
      setCourses(res.courses || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load courses.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      courseName: '',
      courseCode: '',
      description: '',
      categoryGroup: 'Undergraduate',
      accentColor: '#FFD426',
      status: 'active'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updateCourse(editingId, form);
        setNotice(`Course "${form.courseName}" updated.`);
      } else {
        await adminApi.createCourse(form);
        setNotice(`Course "${form.courseName}" created.`);
      }
      resetForm();
      loadCourses();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save course.'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (course) => {
    setEditingId(course._id);
    setForm({
      courseName: course.courseName,
      courseCode: course.courseCode,
      description: course.description || '',
      categoryGroup: course.categoryGroup || 'Undergraduate',
      accentColor: course.accentColor || '#FFD426',
      status: course.status || 'active'
    });
  };

  const toggleStatus = async (course) => {
    setError('');
    setNotice('');
    const nextStatus = course.status === 'active' ? 'inactive' : 'active';
    try {
      await adminApi.updateCourse(course._id, { status: nextStatus });
      setNotice(`Course "${course.courseName}" is now ${nextStatus.toUpperCase()}.`);
      loadCourses();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to toggle course status.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    try {
      await adminApi.deleteCourse(deleteTarget._id);
      setNotice(`Deleted course "${deleteTarget.courseName}".`);
      setDeleteTarget(null);
      loadCourses();
    } catch (err) {
      setDeleteTarget(null);
      setError(extractErrorMessage(err, 'Failed to delete course.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="neo-card bg-neo-purple p-6">
        <NeoBadge variant="yellow">HOMEPAGE CATEGORIES</NeoBadge>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase">Manage Courses</h1>
        <p className="mt-1 text-sm font-semibold">
          Active courses appear automatically on the public homepage and filter dropdowns.
        </p>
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

      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="neo-card bg-white p-6">
        <h2 className="mb-4 font-display text-lg font-bold uppercase">
          {editingId ? 'Edit Course' : 'Add New Course'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="course-name" className="mb-1 block text-xs font-extrabold uppercase">
              Course Name *
            </label>
            <input
              id="course-name"
              type="text"
              required
              value={form.courseName}
              onChange={(e) => setForm((p) => ({ ...p, courseName: e.target.value }))}
              placeholder="e.g. B.Com Honours"
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="course-code" className="mb-1 block text-xs font-extrabold uppercase">
              Course Code *
            </label>
            <input
              id="course-code"
              type="text"
              required
              value={form.courseCode}
              onChange={(e) => setForm((p) => ({ ...p, courseCode: e.target.value.toUpperCase() }))}
              placeholder="e.g. BCOM-HONS"
              className="neo-input font-mono uppercase"
            />
          </div>

          <div>
            <label htmlFor="course-accent" className="mb-1 block text-xs font-extrabold uppercase">
              Card Color Accent
            </label>
            <select
              id="course-accent"
              value={form.accentColor}
              onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
              className="neo-input"
            >
              {ACCENT_SWATCHES.map((s) => (
                <option key={s.hex} value={s.hex}>
                  {s.label} ({s.hex})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="course-desc" className="mb-1 block text-xs font-extrabold uppercase">
              Description
            </label>
            <input
              id="course-desc"
              type="text"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Short description for students..."
              className="neo-input"
            />
          </div>

          <div>
            <label htmlFor="course-status" className="mb-1 block text-xs font-extrabold uppercase">
              Status
            </label>
            <select
              id="course-status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="neo-input"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-3">
          {editingId && (
            <button type="button" onClick={resetForm} className="neo-btn bg-white text-xs">
              Cancel Edit
            </button>
          )}
          <button type="submit" disabled={saving} className="neo-btn bg-neo-yellow text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : editingId ? 'Update Course' : 'Add Course'}
          </button>
        </div>
      </form>

      {/* Courses List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {loading ? (
          <div className="neo-card h-32 animate-pulse bg-white" />
        ) : (
          courses.map((course, idx) => (
            <ScrollReveal key={course._id} variant="pop" delay={(idx % 2) * 55} className="flex">
              <article className="neo-card neo-box-hover w-full bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="border-2 border-black bg-cream px-2 py-0.5 font-mono text-xs font-bold">
                      {course.courseCode}
                    </span>
                    <NeoBadge variant={course.status === 'active' ? 'green' : 'red'}>
                      {course.status}
                    </NeoBadge>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold uppercase">
                    {course.courseName}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-black/75">
                    {course.description || 'No description'}
                  </p>
                  <p className="mt-2 text-xs font-bold">
                    Linked Datesheets: {course.datesheetCount || 0}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-black pt-3">
                <button
                  type="button"
                  onClick={() => startEdit(course)}
                  className="neo-btn bg-neo-yellow px-3 py-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(course)}
                  className="neo-btn bg-cream px-3 py-1.5 text-xs"
                >
                  <Power className="h-3.5 w-3.5" aria-hidden="true" />
                  {course.status === 'active' ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(course)}
                  className="neo-btn bg-neo-red px-3 py-1.5 text-xs text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
              </article>
            </ScrollReveal>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Course?"
        message={`Are you sure you want to delete "${deleteTarget?.courseName}"? Courses with linked datesheets cannot be deleted until those datesheets are removed.`}
        confirmLabel="Delete Course"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
