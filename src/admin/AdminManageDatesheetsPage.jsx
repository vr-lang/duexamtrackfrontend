import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  Edit3,
  Eye,
  FilePlus2,
  FileUp,
  History,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  XCircle
} from 'lucide-react';
import { adminApi } from '../services/api';
import {
  CATEGORY_OPTIONS,
  EXAM_TYPE_OPTIONS,
  SEMESTER_OPTIONS,
  extractErrorMessage,
  formatDate,
  getDatesheetApiPdfUrl,
  toInputDate
} from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ConfirmDialog from '../components/ConfirmDialog';

export default function AdminManageDatesheetsPage() {
  useDocumentTitle('Manage Datesheets');

  const [datesheets, setDatesheets] = useState([]);
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    status: '',
    courseId: '',
    studentCategory: '',
    page: 1
  });

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // View / Edit / Replace PDF native <dialog>
  const [activeModal, setActiveModal] = useState(null); // 'view' | 'edit' | 'replace'
  const [selectedDs, setSelectedDs] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editEntries, setEditEntries] = useState([]);
  const [replaceFile, setReplaceFile] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [modalBusy, setModalBusy] = useState(false);
  const modalRef = useRef(null);
  const modalTitleId = useId();

  useEffect(() => {
    adminApi
      .getCourses()
      .then((res) => setCourses(res.courses || []))
      .catch(() => {});
  }, []);

  const fetchDatesheets = async () => {
    setLoading(true);
    try {
      const params = { limit: 10 };
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await adminApi.getDatesheets(params);
      setDatesheets(res.datesheets || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load datesheets.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatesheets();
  }, [filters]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (activeModal && !dialog.open) {
      dialog.showModal();
    } else if (!activeModal && dialog.open) {
      dialog.close();
    }
  }, [activeModal]);

  const closeModal = () => {
    setActiveModal(null);
    setSelectedDs(null);
    setEditForm(null);
    setReplaceFile(null);
    setRevisionNote('');
  };

  const openDetailsModal = async (ds, mode) => {
    setError('');
    setNotice('');
    try {
      const res = await adminApi.getDatesheetById(ds._id);
      setSelectedDs(res.datesheet);
      setEditForm({
        title: res.datesheet.title,
        courseId: res.datesheet.courseId?._id || res.datesheet.courseId,
        semester: res.datesheet.semester,
        examinationSession: res.datesheet.examinationSession,
        academicYear: res.datesheet.academicYear,
        examinationType: res.datesheet.examinationType,
        studentCategory: res.datesheet.studentCategory,
        publicationDate: toInputDate(res.datesheet.publicationDate),
        status: res.datesheet.status
      });
      setEditEntries(
        (res.examinations || []).map((ex) => ({
          paperCode: ex.paperCode,
          subject: ex.subject || '',
          description: ex.description || ex.subjectName || '',
          subjectName: ex.description || ex.subjectName || '',
          semester: ex.semester || 1,
          examinationDate: toInputDate(ex.examinationDate),
          startTime: ex.startTime || ex.examinationStartTime,
          endTime: ex.endTime || ex.examinationEndTime,
          examinationStartTime: ex.startTime || ex.examinationStartTime,
          examinationEndTime: ex.endTime || ex.examinationEndTime,
          session: ex.session || '',
          paperType: ex.paperType || ex.examinationType
        }))
      );
      setActiveModal(mode);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load datesheet details.'));
    }
  };

  const handleTogglePublish = async (ds) => {
    setError('');
    setNotice('');
    const nextStatus = ds.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.publishDatesheet(ds._id, nextStatus);
      setNotice(
        `Datesheet "${ds.title}" is now ${nextStatus.toUpperCase()}.`
      );
      fetchDatesheets();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to change publication status.'));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!selectedDs || !editForm) return;
    setModalBusy(true);
    setError('');
    try {
      await adminApi.updateDatesheet(selectedDs._id, {
        ...editForm,
        entries: editEntries
      });
      setNotice(`Datesheet "${editForm.title}" updated successfully.`);
      closeModal();
      fetchDatesheets();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update datesheet.'));
    } finally {
      setModalBusy(false);
    }
  };

  const MAX_PDF_BYTES = 30 * 1024 * 1024;

  const handleReplacePdf = async (e) => {
    e.preventDefault();
    if (!selectedDs || !replaceFile) {
      setError('Please upload a valid PDF file.');
      return;
    }
    const lowerName = (replaceFile.name || '').toLowerCase();
    if (
      (replaceFile.type !== 'application/pdf' && replaceFile.type !== 'application/x-pdf') ||
      !lowerName.endsWith('.pdf')
    ) {
      setError('Please upload a valid PDF file.');
      return;
    }
    if (replaceFile.size > MAX_PDF_BYTES) {
      setError('File size exceeds the maximum limit of 30 MB.');
      return;
    }
    setModalBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('pdf', replaceFile);
      fd.append('revisionNote', revisionNote || 'Revised official DU PDF uploaded');
      fd.append('entries', JSON.stringify(editEntries));

      await adminApi.updateDatesheet(selectedDs._id, fd);
      setNotice(
        `Replaced PDF for "${selectedDs.title}". Revision history updated.`
      );
      closeModal();
      fetchDatesheets();
    } catch (err) {
      setError(extractErrorMessage(err, 'Upload failed. Please try again.'));
    } finally {
      setModalBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await adminApi.deleteDatesheet(deleteTarget._id);
      setNotice(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      fetchDatesheets();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete datesheet.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="neo-card flex flex-wrap items-center justify-between gap-4 bg-white p-6">
        <div>
          <NeoBadge variant="blue">REVISION CONTROL ENABLED</NeoBadge>
          <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight">
            Manage Datesheets ({pagination.total})
          </h1>
        </div>
        <Link to="/admin/upload" className="neo-btn bg-neo-yellow text-xs">
          <FileUp className="h-4 w-4" aria-hidden="true" />
          Upload New Datesheet
        </Link>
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

      {/* Search & Filters */}
      <section className="neo-card bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="adm-ds-q" className="mb-1 block text-xs font-extrabold uppercase">
              Search
            </label>
            <div className="relative">
              <input
                id="adm-ds-q"
                type="search"
                value={filters.q}
                onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value, page: 1 }))}
                placeholder="Title or session..."
                className="neo-input pr-9"
              />
              <Search className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 text-black/60" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="adm-ds-status" className="mb-1 block text-xs font-extrabold uppercase">
              Status
            </label>
            <select
              id="adm-ds-status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
              className="neo-input"
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="adm-ds-course" className="mb-1 block text-xs font-extrabold uppercase">
              Course
            </label>
            <select
              id="adm-ds-course"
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
          </div>

          <div>
            <label htmlFor="adm-ds-cat" className="mb-1 block text-xs font-extrabold uppercase">
              Category
            </label>
            <select
              id="adm-ds-cat"
              value={filters.studentCategory}
              onChange={(e) =>
                setFilters((p) => ({ ...p, studentCategory: e.target.value, page: 1 }))
              }
              className="neo-input"
            >
              <option value="">All Categories</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Datesheets Table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="admin-datesheets-caption"
        className="neo-table-wrap border-[3px] border-black bg-white shadow-neo"
      >
        <table className="neo-responsive-table w-full min-w-[980px] border-collapse text-left text-xs">
          <caption id="admin-datesheets-caption" className="visually-hidden">
            Administrator datesheets management table
          </caption>
          <thead className="border-b-[3px] border-black bg-neo-purple">
            <tr className="font-display uppercase">
              <th scope="col" className="border-r-2 border-black px-3.5 py-3">
                Datesheet Title
              </th>
              <th scope="col" className="border-r-2 border-black px-3.5 py-3">
                Course & Sem
              </th>
              <th scope="col" className="border-r-2 border-black px-3.5 py-3">
                Session & Year
              </th>
              <th scope="col" className="border-r-2 border-black px-3.5 py-3">
                Updated / Rev
              </th>
              <th scope="col" className="border-r-2 border-black px-3.5 py-3">
                Status
              </th>
              <th scope="col" className="px-3.5 py-3">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center font-bold">
                  Loading datesheets...
                </td>
              </tr>
            ) : datesheets.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center font-bold">
                  No datesheets found matching your filters.
                </td>
              </tr>
            ) : (
              datesheets.map((ds, idx) => (
                <tr
                  key={ds._id}
                  className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-cream'
                  }`}
                >
                  <td data-label="Title" className="border-r-2 border-black px-3.5 py-3">
                    <div className="font-display text-sm font-bold">{ds.title}</div>
                    <div className="mt-0.5 text-black/70">
                      {ds.studentCategory} • {ds.paperCount ?? 0} papers
                    </div>
                  </td>
                  <td data-label="Course & Sem" className="border-r-2 border-black px-3.5 py-3 font-semibold">
                    <div>{ds.courseId?.courseName || '—'}</div>
                    <div className="text-black/70">{ds.semester}</div>
                  </td>
                  <td data-label="Session & Year" className="border-r-2 border-black px-3.5 py-3 font-semibold">
                    <div>{ds.examinationSession}</div>
                    <div className="font-mono text-black/70">{ds.academicYear}</div>
                  </td>
                  <td data-label="Updated / Rev" className="border-r-2 border-black px-3.5 py-3">
                    <div className="font-mono font-bold">{formatDate(ds.lastUpdated)}</div>
                    <div className="mt-1 flex items-center gap-1">
                      <span className="font-bold">Rev #{ds.revisionNumber || 1}</span>
                      {ds.isRevised && <NeoBadge variant="red">REVISED</NeoBadge>}
                    </div>
                  </td>
                  <td data-label="Status" className="border-r-2 border-black px-3.5 py-3">
                    <NeoBadge
                      variant={
                        ds.status === 'published'
                          ? 'green'
                          : ds.status === 'draft'
                          ? 'yellow'
                          : 'cream'
                      }
                    >
                      {ds.status}
                    </NeoBadge>
                  </td>
                  <td data-label="Actions" className="px-3.5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDetailsModal(ds, 'view')}
                        className="inline-flex items-center gap-1 border-2 border-black bg-white px-2.5 py-1.5 font-bold uppercase hover:bg-neo-blue/30"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openDetailsModal(ds, 'edit')}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-yellow px-2.5 py-1.5 font-bold uppercase"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(ds)}
                        className={`inline-flex items-center gap-1 border-2 border-black px-2.5 py-1.5 font-bold uppercase ${
                          ds.status === 'published' ? 'bg-cream' : 'bg-neo-green'
                        }`}
                      >
                        {ds.status === 'published' ? (
                          <>
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Publish
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDetailsModal(ds, 'replace')}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-purple px-2.5 py-1.5 font-bold uppercase"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Replace PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ds)}
                        className="inline-flex items-center gap-1 border-2 border-black bg-neo-red px-2.5 py-1.5 font-bold uppercase text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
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
            onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
            className="neo-btn bg-white text-xs"
          >
            Next
          </button>
        </div>
      )}

      {/* Native <dialog> for View / Edit / Replace PDF */}
      <dialog
        ref={modalRef}
        aria-labelledby={modalTitleId}
        onCancel={(e) => {
          e.preventDefault();
          if (!modalBusy) closeModal();
        }}
        className="w-full max-w-4xl"
      >
        {selectedDs && (
          <div className="max-h-[86dvh] overflow-y-auto bg-cream p-6">
            <div className="mb-4 flex items-start justify-between gap-4 border-b-[3px] border-black pb-3">
              <h1 id={modalTitleId} className="font-display text-xl font-bold uppercase">
                {activeModal === 'view' && `View: ${selectedDs.title}`}
                {activeModal === 'edit' && `Edit Datesheet: ${selectedDs.title}`}
                {activeModal === 'replace' && `Replace Official PDF (Rev #${(selectedDs.revisionNumber || 1) + 1})`}
              </h1>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center border-2 border-black bg-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {activeModal === 'view' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-4 text-xs">
                  <div>
                    <p className="font-bold">
                      {selectedDs.courseId?.courseName} • {selectedDs.semester} •{' '}
                      {selectedDs.examinationSession} ({selectedDs.studentCategory})
                    </p>
                    <p className="mt-1 text-black/70">
                      Published: {formatDate(selectedDs.publicationDate)} • Last Updated:{' '}
                      {formatDate(selectedDs.lastUpdated)}
                    </p>
                  </div>
                  <a
                    href={getDatesheetApiPdfUrl(selectedDs._id, false)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neo-btn bg-neo-yellow px-3 py-1.5 text-xs"
                  >
                    Open PDF
                  </a>
                </div>

                <div>
                  <h2 className="mb-2 font-display text-sm font-bold uppercase">
                    Verified Papers ({editEntries.length})
                  </h2>
                  <div className="max-h-60 overflow-auto border-2 border-black bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b-2 border-black bg-neo-purple">
                        <tr>
                          <th className="border-r-2 border-black px-3 py-2">Code</th>
                          <th className="border-r-2 border-black px-3 py-2">Subject</th>
                          <th className="border-r-2 border-black px-3 py-2">Date</th>
                          <th className="px-3 py-2">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {editEntries.map((row, idx) => (
                          <tr key={idx} className="border-b border-black last:border-b-0">
                            <td className="border-r-2 border-black px-3 py-2 font-mono font-bold">
                              {row.paperCode}
                            </td>
                            <td className="border-r-2 border-black px-3 py-2 font-semibold">
                              {row.subjectName}
                            </td>
                            <td className="border-r-2 border-black px-3 py-2">{row.examinationDate}</td>
                            <td className="px-3 py-2 font-mono">
                              {row.examinationStartTime}–{row.examinationEndTime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {selectedDs.revisionHistory?.length > 0 && (
                  <div className="border-2 border-black bg-white p-4">
                    <h2 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold uppercase">
                      <History className="h-4 w-4" aria-hidden="true" />
                      Revision History
                    </h2>
                    <ul className="space-y-1.5 text-xs">
                      {selectedDs.revisionHistory.map((rev) => (
                        <li key={rev.revisionNumber} className="flex justify-between">
                          <span>
                            <strong>Rev #{rev.revisionNumber}:</strong> {rev.note}
                          </span>
                          <span className="font-mono">{formatDate(rev.updatedAt)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {activeModal === 'edit' && editForm && (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="edit-title" className="mb-1 block text-xs font-extrabold uppercase">
                      Title
                    </label>
                    <input
                      id="edit-title"
                      type="text"
                      required
                      value={editForm.title}
                      onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                      className="neo-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-course" className="mb-1 block text-xs font-extrabold uppercase">
                      Course
                    </label>
                    <select
                      id="edit-course"
                      value={editForm.courseId}
                      onChange={(e) => setEditForm((p) => ({ ...p, courseId: e.target.value }))}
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
                    <label htmlFor="edit-sem" className="mb-1 block text-xs font-extrabold uppercase">
                      Semester
                    </label>
                    <select
                      id="edit-sem"
                      value={editForm.semester}
                      onChange={(e) => setEditForm((p) => ({ ...p, semester: e.target.value }))}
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
                    <label htmlFor="edit-sess" className="mb-1 block text-xs font-extrabold uppercase">
                      Session
                    </label>
                    <input
                      id="edit-sess"
                      type="text"
                      required
                      value={editForm.examinationSession}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, examinationSession: e.target.value }))
                      }
                      className="neo-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-type" className="mb-1 block text-xs font-extrabold uppercase">
                      Exam Type
                    </label>
                    <select
                      id="edit-type"
                      value={editForm.examinationType}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, examinationType: e.target.value }))
                      }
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

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold uppercase">
                      Examination Entries ({editEntries.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setEditEntries((p) => [
                          ...p,
                          {
                            paperCode: '',
                            subjectName: '',
                            examinationDate: new Date().toISOString().slice(0, 10),
                            examinationStartTime: '09:30 AM',
                            examinationEndTime: '12:30 PM',
                            examinationType: editForm.examinationType
                          }
                        ])
                      }
                      className="neo-btn bg-neo-green px-3 py-1 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Row
                    </button>
                  </div>
                  <div className="max-h-60 space-y-2 overflow-auto border-2 border-black bg-white p-3">
                    {editEntries.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 border-b border-black pb-2 sm:grid-cols-12">
                        <input
                          type="text"
                          required
                          placeholder="Code"
                          value={row.paperCode}
                          onChange={(e) =>
                            setEditEntries((p) =>
                              p.map((r, i) =>
                                i === idx ? { ...r, paperCode: e.target.value.toUpperCase() } : r
                              )
                            )
                          }
                          className="border-2 border-black px-2 py-1 font-mono text-xs uppercase sm:col-span-2"
                        />
                        <input
                          type="number"
                          min={1}
                          max={8}
                          required
                          placeholder="Sem"
                          value={row.semester ?? 1}
                          onChange={(e) =>
                            setEditEntries((p) =>
                              p.map((r, i) =>
                                i === idx ? { ...r, semester: Number(e.target.value) || 1 } : r
                              )
                            )
                          }
                          className="border-2 border-black px-2 py-1 font-mono text-xs sm:col-span-1"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Description"
                          value={row.description || row.subjectName}
                          onChange={(e) =>
                            setEditEntries((p) =>
                              p.map((r, i) =>
                                i === idx
                                  ? { ...r, description: e.target.value, subjectName: e.target.value }
                                  : r
                              )
                            )
                          }
                          className="border-2 border-black px-2 py-1 text-xs sm:col-span-4"
                        />
                        <input
                          type="date"
                          required
                          value={row.examinationDate}
                          onChange={(e) =>
                            setEditEntries((p) =>
                              p.map((r, i) =>
                                i === idx ? { ...r, examinationDate: e.target.value } : r
                              )
                            )
                          }
                          className="border-2 border-black px-2 py-1 text-xs sm:col-span-2"
                        />
                        <input
                          type="text"
                          required
                          value={row.startTime || row.examinationStartTime}
                          onChange={(e) =>
                            setEditEntries((p) =>
                              p.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      startTime: e.target.value,
                                      examinationStartTime: e.target.value
                                    }
                                  : r
                              )
                            )
                          }
                          className="border-2 border-black px-2 py-1 text-xs sm:col-span-2"
                        />
                        <button
                          type="button"
                          aria-label="Remove entry"
                          onClick={() => setEditEntries((p) => p.filter((_, i) => i !== idx))}
                          className="border-2 border-black bg-neo-red px-2 py-1 text-white sm:col-span-1"
                        >
                          <Trash2 className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={closeModal} className="neo-btn bg-white text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={modalBusy} className="neo-btn bg-neo-yellow text-xs">
                    {modalBusy ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {activeModal === 'replace' && (
              <form onSubmit={handleReplacePdf} className="space-y-4">
                <p className="border-2 border-black bg-neo-yellow/40 p-3 text-xs font-bold">
                  Uploading a replacement PDF automatically increments the revision number, flags
                  this datesheet as REVISED, and preserves the previous version in Revision History.
                </p>

                <div>
                  <label htmlFor="replace-pdf-input" className="mb-1 block text-xs font-extrabold uppercase">
                    New Official DU PDF * (Maximum file size: 30 MB)
                  </label>
                  <input
                    id="replace-pdf-input"
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.size > MAX_PDF_BYTES) {
                        setError('File size exceeds the maximum limit of 30 MB.');
                        setReplaceFile(null);
                        e.target.value = '';
                        return;
                      }
                      setError('');
                      setReplaceFile(file);
                    }}
                    className="neo-input"
                  />
                  <p className="mt-1 text-[11px] font-bold text-black/75">
                    Maximum file size: 30 MB
                  </p>
                </div>

                <div>
                  <label htmlFor="replace-note-input" className="mb-1 block text-xs font-extrabold uppercase">
                    Revision Note *
                  </label>
                  <input
                    id="replace-note-input"
                    type="text"
                    required
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="e.g. Revised per DU Notification dated 28.04.2026"
                    className="neo-input"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={closeModal} className="neo-btn bg-white text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={modalBusy} className="neo-btn bg-neo-purple text-xs">
                    <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                    {modalBusy ? 'Uploading Revision...' : 'Upload Revised PDF'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Datesheet?"
        message={`This will permanently remove "${deleteTarget?.title}" and all linked examination schedule entries.`}
        confirmLabel="Delete Datesheet"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
