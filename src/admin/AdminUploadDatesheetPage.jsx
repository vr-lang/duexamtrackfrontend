import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSearch,
  Plus,
  Save,
  Trash2,
  XCircle
} from 'lucide-react';
import { adminApi } from '../services/api';
import {
  CATEGORY_OPTIONS,
  EXAM_TYPE_OPTIONS,
  SEMESTER_OPTIONS,
  extractErrorMessage,
  getPdfUrl
} from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';

const MAX_PDF_BYTES = 30 * 1024 * 1024;

const STATUS_BADGE = {
  green: { label: 'GREEN', variant: 'green' },
  yellow: { label: 'YELLOW', variant: 'yellow' },
  red: { label: 'RED', variant: 'red' }
};

export default function AdminUploadDatesheetPage() {
  useDocumentTitle('Upload & Verify Datesheet');
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [meta, setMeta] = useState({
    title: '',
    university: 'University of Delhi',
    course: '',
    courseId: '',
    scheme: '',
    semester: 'Semester I, III, V & VII',
    semestersCoveredText: '',
    examinationSession: 'December 2026',
    academicYear: '2026',
    examinationType: 'Theory',
    studentCategory: 'Regular',
    studentCategories: ['Regular'],
    publicationDate: new Date().toISOString().slice(0, 10)
  });

  const [pdfFile, setPdfFile] = useState(null);
  const [extractedPdf, setExtractedPdf] = useState(null);
  const [entries, setEntries] = useState([]);
  const [documentNotes, setDocumentNotes] = useState([]);
  const [validationReport, setValidationReport] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [rawTextPreview, setRawTextPreview] = useState('');
  const [showRawText, setShowRawText] = useState(false);
  const [showSideBySidePdf, setShowSideBySidePdf] = useState(true);

  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getCourses(), adminApi.getSessions()])
      .then(([cRes, sRes]) => {
        const list = cRes.courses || [];
        setCourses(list);
        setSessions(sRes.sessions || []);
        if (list.length > 0 && !meta.courseId) {
          setMeta((p) => ({
            ...p,
            courseId: list[0]._id,
            course: p.course || list[0].courseName
          }));
        }
      })
      .catch(() => {});
  }, []);

  const validateSelectedPdf = (file) => {
    if (!file) return 'Please upload a valid PDF file.';
    const lowerName = (file.name || '').toLowerCase();
    const isPdf =
      file.type === 'application/pdf' ||
      file.type === 'application/x-pdf' ||
      lowerName.endsWith('.pdf');
    if (!isPdf) {
      return 'Please upload a valid PDF file.';
    }
    if (file.size > MAX_PDF_BYTES) {
      return 'File size exceeds the maximum limit of 30 MB.';
    }
    if (file.size === 0) {
      return 'Please upload a valid PDF file.';
    }
    return '';
  };

  const handleFileChange = (e) => {
    setError('');
    setSuccessMsg('');
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPdfFile(null);
      return;
    }
    const validationErr = validateSelectedPdf(file);
    if (validationErr) {
      setPdfFile(null);
      setError(validationErr);
      e.target.value = '';
      return;
    }
    setPdfFile(file);
  };

  const handleExtractPdf = async () => {
    setError('');
    setSuccessMsg('');
    const validationErr = validateSelectedPdf(pdfFile);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setExtracting(true);
    setUploadProgress(0);
    try {
      const fd = new FormData();
      fd.append('pdf', pdfFile);

      const res = await adminApi.extractDatesheetPdf(fd, (progressEvent) => {
        if (progressEvent.total) {
          setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      });
      setExtractedPdf({
        originalPdfUrl: res.originalPdfUrl,
        originalPdfName: res.originalPdfName,
        strategy: res.strategy,
        numPages: res.numPages
      });

      const docMeta = res.metadata || {};
      const matchedCourseId = docMeta.suggestedCourseId || meta.courseId;
      const semNumbers = Array.isArray(docMeta.semestersCovered) ? docMeta.semestersCovered : [];
      const cats = Array.isArray(docMeta.studentCategories) && docMeta.studentCategories.length > 0
        ? docMeta.studentCategories
        : [meta.studentCategory];

      setMeta((prev) => ({
        ...prev,
        university: docMeta.university || prev.university,
        course: docMeta.course || prev.course,
        courseId: matchedCourseId,
        scheme: docMeta.scheme || prev.scheme,
        examinationSession: docMeta.examinationSession || prev.examinationSession,
        academicYear: docMeta.academicYear || prev.academicYear,
        semestersCoveredText: semNumbers.join(', '),
        semester: semNumbers.length > 0 ? `Semester ${semNumbers.join(', ')}` : prev.semester,
        studentCategories: cats,
        studentCategory: cats[0] || prev.studentCategory,
        title:
          prev.title ||
          [docMeta.course, docMeta.scheme, docMeta.examinationSession]
            .filter(Boolean)
            .join(' — ') ||
          res.originalPdfName.replace(/\.pdf$/i, '')
      }));

      setEntries(res.entries || []);
      setDocumentNotes(res.documentNotes || []);
      setValidationReport(res.validationReport || null);
      setWarnings(res.warnings || []);
      setRawTextPreview(res.rawTextPreview || '');
      setVerifiedChecked(false);
    } catch (err) {
      if (err?.response?.status === 422) {
        setError('Unable to extract the datesheet. Please check the PDF.');
      } else if (err?.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Upload failed. Please try again.');
      }
    } finally {
      setExtracting(false);
    }
  };

  const toggleCategory = (cat) => {
    setMeta((prev) => {
      const exists = prev.studentCategories.includes(cat);
      const next = exists
        ? prev.studentCategories.filter((c) => c !== cat)
        : [...prev.studentCategories, cat];
      return {
        ...prev,
        studentCategories: next.length > 0 ? next : [cat],
        studentCategory: (next.length > 0 ? next : [cat])[0]
      };
    });
  };

  const addEntryRow = () => {
    setEntries((prev) => [
      ...prev,
      {
        examinationDate: new Date().toISOString().slice(0, 10),
        examinationDay: '',
        startTime: '02:30 PM',
        endTime: '05:30 PM',
        session: 'EVENING',
        paperType: meta.examinationType,
        subject: meta.course || 'COMMERCE',
        semester: 1,
        paperCode: '',
        description: '',
        sourcePage: 1,
        verificationStatus: 'yellow',
        validationNotes: ['Manually added entry — verify before publishing.']
      }
    ]);
  };

  const updateEntry = (idx, field, value) => {
    setEntries((prev) => {
      const next = [...prev];
      const updated = {
        ...next[idx],
        [field]:
          field === 'paperCode'
            ? String(value).toUpperCase()
            : field === 'semester'
            ? Number(value) || ''
            : value
      };
      next[idx] = updated;
      return next;
    });
  };

  const removeEntry = (idx) => {
    setEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitDatesheet = async (targetStatus) => {
    setError('');
    setSuccessMsg('');

    if (!extractedPdf?.originalPdfUrl) {
      setError('Please upload and extract the official DU PDF before saving.');
      return;
    }

    if (!meta.title || !meta.courseId || !meta.examinationSession || !meta.academicYear) {
      setError('Title, course, examination session, and academic year are required.');
      return;
    }

    if (targetStatus === 'published' && !verifiedChecked) {
      setError(
        'Please tick the verification checkbox confirming you checked all extracted rows against the original PDF before publishing.'
      );
      return;
    }

    if (targetStatus === 'published' && entries.length === 0) {
      setError('Cannot publish a datesheet with 0 examination entries.');
      return;
    }

    const semestersCovered = meta.semestersCoveredText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10);

    setSaving(true);
    try {
      const res = await adminApi.createDatesheet({
        title: meta.title,
        university: meta.university,
        course: meta.course,
        courseId: meta.courseId,
        scheme: meta.scheme,
        semester: meta.semester,
        semestersCovered,
        examinationSession: meta.examinationSession,
        academicYear: meta.academicYear,
        examinationType: meta.examinationType,
        studentCategory: meta.studentCategory,
        studentCategories: meta.studentCategories,
        documentNotes,
        publicationDate: meta.publicationDate,
        originalPdfUrl: extractedPdf.originalPdfUrl,
        originalPdfName: extractedPdf.originalPdfName,
        status: targetStatus,
        verified: targetStatus === 'published' ? verifiedChecked : false,
        extractionSummary: validationReport,
        entries
      });

      setSuccessMsg(
        `Datesheet saved as ${res.datesheet.status.toUpperCase()} with ${res.examinationsCount} examination record(s).`
      );
      setTimeout(() => navigate('/admin/datesheets'), 1000);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save datesheet.'));
    } finally {
      setSaving(false);
    }
  };

  const greenCount = entries.filter((e) => e.verificationStatus === 'green').length;
  const yellowCount = entries.filter((e) => e.verificationStatus === 'yellow').length;
  const redCount = entries.filter((e) => e.verificationStatus === 'red').length;

  return (
    <div className="space-y-6">
      <div className="neo-card bg-neo-yellow p-6">
        <NeoBadge variant="black">DU DATESHEET EXTRACTION ENGINE</NeoBadge>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight">
          Upload & Verify Official Datesheet PDF
        </h1>
        <p className="mt-1 text-sm font-semibold">
          Dual-strategy extraction (coordinate-aware PDF text + OCR fallback for scanned PDFs).
          Extracted schedules always require admin verification before publishing.
        </p>
      </div>

      {error && (
        <div role="alert" className="border-[3px] border-black bg-neo-red p-4 text-sm font-bold text-white">
          {error}
        </div>
      )}

      {successMsg && (
        <div role="status" className="border-[3px] border-black bg-neo-green p-4 text-sm font-bold text-black">
          {successMsg}
        </div>
      )}

      {/* Step 1: Upload & Extract */}
      <section className="neo-card bg-white p-6">
        <h2 className="mb-4 border-b-2 border-black pb-2 font-display text-lg font-bold uppercase">
          1. Select Official DU Datesheet PDF & Run Extraction
        </h2>

        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[260px] flex-1">
            <label htmlFor="ds-pdf" className="mb-1 block text-xs font-extrabold uppercase">
              Official DU Datesheet PDF * (Maximum file size: 30 MB)
            </label>
            <input
              id="ds-pdf"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="neo-input"
            />
            <p className="mt-1 text-[11px] font-bold text-black/75">
              Maximum file size: 30 MB • PDF format only
              {pdfFile ? ` • Selected: ${pdfFile.name} (${(pdfFile.size / (1024 * 1024)).toFixed(2)} MB)` : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={extracting || !pdfFile}
            onClick={handleExtractPdf}
            className="neo-btn bg-neo-blue text-xs text-black"
          >
            <FileSearch className="h-4 w-4" aria-hidden="true" />
            {extracting ? 'Uploading & Extracting...' : 'Upload & Extract Datesheet'}
          </button>
        </div>

        {extracting && (
          <div className="mt-4 border-2 border-black bg-cream p-3">
            <label htmlFor="ds-upload-progress" className="mb-1 block text-xs font-bold uppercase">
              {uploadProgress < 100
                ? `Uploading PDF: ${uploadProgress}%`
                : 'Extracting datesheet pages & validating entries...'}
            </label>
            <progress
              id="ds-upload-progress"
              className="neo-progress"
              value={uploadProgress < 100 ? uploadProgress : undefined}
              max={100}
            />
          </div>
        )}

        {extractedPdf && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-cream px-4 py-3 text-xs font-bold">
            <div className="flex flex-wrap items-center gap-2">
              <NeoBadge variant="blue">
                Strategy: {extractedPdf.strategy === 'ocr-tesseract' ? 'OCR Fallback (Tesseract)' : 'PDF Coordinate Text'}
              </NeoBadge>
              <span>
                {extractedPdf.originalPdfName} ({extractedPdf.numPages} page(s) •{' '}
                {validationReport?.totalGroupsFound ?? 0} exam group(s))
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowSideBySidePdf((p) => !p)}
                className="inline-flex items-center gap-1 underline"
              >
                {showSideBySidePdf ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showSideBySidePdf ? 'Hide Original PDF' : 'View Original PDF'}
              </button>
              {rawTextPreview && (
                <button
                  type="button"
                  onClick={() => setShowRawText((p) => !p)}
                  className="underline"
                >
                  {showRawText ? 'Hide Raw Text' : 'Inspect Raw Text'}
                </button>
              )}
            </div>
          </div>
        )}

        {showRawText && rawTextPreview && (
          <pre className="mt-3 max-h-56 overflow-auto border-2 border-black bg-cream p-3 font-mono text-xs">
            {rawTextPreview}
          </pre>
        )}
      </section>

      {extractedPdf && (
        <div className={`grid grid-cols-1 gap-6 ${showSideBySidePdf ? '2xl:grid-cols-12' : ''}`}>
          {/* Left / Primary Verification Panel */}
          <div className={`space-y-6 ${showSideBySidePdf ? '2xl:col-span-8' : ''}`}>
            {/* Document Information */}
            <section className="neo-card bg-white p-6">
              <h2 className="mb-4 border-b-2 border-black pb-2 font-display text-lg font-bold uppercase">
                2. Document Information
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label htmlFor="ds-title" className="mb-1 block text-xs font-extrabold uppercase">
                    Datesheet Title *
                  </label>
                  <input
                    id="ds-title"
                    type="text"
                    required
                    value={meta.title}
                    onChange={(e) => setMeta((p) => ({ ...p, title: e.target.value }))}
                    className="neo-input"
                  />
                </div>

                <div>
                  <label htmlFor="ds-course-id" className="mb-1 block text-xs font-extrabold uppercase">
                    Linked DU Course Category *
                  </label>
                  <select
                    id="ds-course-id"
                    value={meta.courseId}
                    onChange={(e) => setMeta((p) => ({ ...p, courseId: e.target.value }))}
                    className="neo-input"
                  >
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.courseName} ({c.courseCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ds-course-label" className="mb-1 block text-xs font-extrabold uppercase">
                    Extracted Course Name
                  </label>
                  <input
                    id="ds-course-label"
                    type="text"
                    value={meta.course}
                    onChange={(e) => setMeta((p) => ({ ...p, course: e.target.value }))}
                    placeholder="e.g. B.Com (Prog)"
                    className="neo-input"
                  />
                </div>

                <div>
                  <label htmlFor="ds-scheme" className="mb-1 block text-xs font-extrabold uppercase">
                    Scheme
                  </label>
                  <input
                    id="ds-scheme"
                    type="text"
                    value={meta.scheme}
                    onChange={(e) => setMeta((p) => ({ ...p, scheme: e.target.value }))}
                    placeholder="e.g. NEP-UGCF-2022"
                    className="neo-input"
                  />
                </div>

                <div>
                  <label htmlFor="ds-session" className="mb-1 block text-xs font-extrabold uppercase">
                    Examination Session *
                  </label>
                  <input
                    id="ds-session"
                    type="text"
                    list="admin-session-options"
                    value={meta.examinationSession}
                    onChange={(e) => setMeta((p) => ({ ...p, examinationSession: e.target.value }))}
                    className="neo-input"
                  />
                  <datalist id="admin-session-options">
                    {Array.from(new Set(sessions.map((s) => s.sessionName))).map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="ds-year" className="mb-1 block text-xs font-extrabold uppercase">
                    Academic Year *
                  </label>
                  <input
                    id="ds-year"
                    type="text"
                    value={meta.academicYear}
                    onChange={(e) => setMeta((p) => ({ ...p, academicYear: e.target.value }))}
                    className="neo-input"
                  />
                </div>

                <div>
                  <label htmlFor="ds-semesters" className="mb-1 block text-xs font-extrabold uppercase">
                    Semesters Covered (Numbers)
                  </label>
                  <input
                    id="ds-semesters"
                    type="text"
                    value={meta.semestersCoveredText}
                    onChange={(e) =>
                      setMeta((p) => ({
                        ...p,
                        semestersCoveredText: e.target.value,
                        semester: e.target.value ? `Semester ${e.target.value}` : p.semester
                      }))
                    }
                    placeholder="e.g. 1, 3, 5, 7"
                    className="neo-input font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="ds-type" className="mb-1 block text-xs font-extrabold uppercase">
                    Examination Type
                  </label>
                  <select
                    id="ds-type"
                    value={meta.examinationType}
                    onChange={(e) => setMeta((p) => ({ ...p, examinationType: e.target.value }))}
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
                  <label htmlFor="ds-pubdate" className="mb-1 block text-xs font-extrabold uppercase">
                    Publication Date
                  </label>
                  <input
                    id="ds-pubdate"
                    type="date"
                    value={meta.publicationDate}
                    onChange={(e) => setMeta((p) => ({ ...p, publicationDate: e.target.value }))}
                    className="neo-input"
                  />
                </div>

                <div>
                  <span className="mb-1 block text-xs font-extrabold uppercase">
                    Student Categories
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const active = meta.studentCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategory(cat)}
                          className={`border-2 border-black px-2.5 py-1.5 text-xs font-bold uppercase ${
                            active ? 'bg-neo-yellow' : 'bg-cream'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Validation Summary & Warnings */}
            <section className="neo-card bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-3">
                <h2 className="font-display text-lg font-bold uppercase">
                  3. Validation Indicators & Warnings
                </h2>
                <div className="flex flex-wrap gap-2">
                  <NeoBadge variant="green">GREEN: {greenCount}</NeoBadge>
                  <NeoBadge variant="yellow">YELLOW: {yellowCount}</NeoBadge>
                  <NeoBadge variant="red">RED: {redCount}</NeoBadge>
                </div>
              </div>

              {warnings.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {warnings.map((w, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 border-2 border-black bg-neo-yellow/40 p-3 text-xs font-bold"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs font-bold text-black/75">
                  All extracted rows passed structural consistency checks. Review any YELLOW/RED rows
                  below before publishing.
                </p>
              )}
            </section>

            {/* Examination Records Table */}
            <section className="neo-card bg-white p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold uppercase">
                    4. Examination Records ({entries.length})
                  </h2>
                  <p className="text-xs font-semibold text-black/75">
                    Edit any cell directly, add missing rows, or remove invalid rows.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addEntryRow}
                  className="neo-btn bg-neo-green px-3.5 py-2 text-xs"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Missing Entry
                </button>
              </div>

              {entries.length === 0 ? (
                <div className="border-2 border-black bg-cream p-5 text-center text-sm font-semibold">
                  No examination entries extracted. Click &ldquo;Add Missing Entry&rdquo; to enter rows.
                </div>
              ) : (
                <div className="overflow-x-auto border-2 border-black">
                  <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                    <thead className="border-b-2 border-black bg-neo-purple">
                      <tr className="font-display uppercase">
                        <th className="border-r-2 border-black px-2 py-2.5">Status</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Date</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Start / End Time</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Session</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Subject</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Sem</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Paper Code</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Description</th>
                        <th className="border-r-2 border-black px-2 py-2.5">Pg</th>
                        <th className="px-2 py-2.5">Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((row, idx) => {
                        const badgeInfo = STATUS_BADGE[row.verificationStatus] || STATUS_BADGE.yellow;
                        return (
                          <tr
                            key={idx}
                            className={`border-b-2 border-black last:border-b-0 ${
                              row.verificationStatus === 'red'
                                ? 'bg-neo-red/10'
                                : row.verificationStatus === 'yellow'
                                ? 'bg-neo-yellow/15'
                                : 'bg-white'
                            }`}
                          >
                            <td className="border-r-2 border-black p-2 align-top">
                              <NeoBadge variant={badgeInfo.variant}>{badgeInfo.label}</NeoBadge>
                              {row.validationNotes?.length > 0 && (
                                <p className="mt-1 max-w-[140px] text-[10px] font-semibold text-black/80">
                                  {row.validationNotes[0]}
                                </p>
                              )}
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="date"
                                aria-label={`Date row ${idx + 1}`}
                                value={row.examinationDate || ''}
                                onChange={(e) => updateEntry(idx, 'examinationDate', e.target.value)}
                                className="w-32 border-2 border-black px-1.5 py-1 font-mono"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top space-y-1">
                              <input
                                type="text"
                                aria-label={`Start time row ${idx + 1}`}
                                value={row.startTime || ''}
                                onChange={(e) => updateEntry(idx, 'startTime', e.target.value)}
                                className="w-24 border-2 border-black px-1.5 py-1 font-mono"
                              />
                              <input
                                type="text"
                                aria-label={`End time row ${idx + 1}`}
                                value={row.endTime || ''}
                                onChange={(e) => updateEntry(idx, 'endTime', e.target.value)}
                                className="w-24 border-2 border-black px-1.5 py-1 font-mono"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="text"
                                aria-label={`Session row ${idx + 1}`}
                                value={row.session || ''}
                                onChange={(e) => updateEntry(idx, 'session', e.target.value.toUpperCase())}
                                className="w-24 border-2 border-black px-1.5 py-1 uppercase"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="text"
                                aria-label={`Subject row ${idx + 1}`}
                                value={row.subject || ''}
                                onChange={(e) => updateEntry(idx, 'subject', e.target.value)}
                                className="w-36 border-2 border-black px-1.5 py-1 font-semibold"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="number"
                                min={1}
                                max={8}
                                aria-label={`Semester row ${idx + 1}`}
                                value={row.semester ?? ''}
                                onChange={(e) => updateEntry(idx, 'semester', e.target.value)}
                                className="w-14 border-2 border-black px-1.5 py-1 font-mono font-bold"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="text"
                                aria-label={`Paper code row ${idx + 1}`}
                                value={row.paperCode || ''}
                                onChange={(e) => updateEntry(idx, 'paperCode', e.target.value)}
                                className="w-28 border-2 border-black px-1.5 py-1 font-mono font-bold"
                              />
                            </td>
                            <td className="border-r-2 border-black p-2 align-top">
                              <input
                                type="text"
                                aria-label={`Description row ${idx + 1}`}
                                value={row.description || ''}
                                onChange={(e) => updateEntry(idx, 'description', e.target.value)}
                                className="w-56 border-2 border-black px-1.5 py-1 font-semibold"
                              />
                              {(row.ocrExtractedText || row.rawPdfText) && (
                                <div className="mt-1.5 space-y-0.5 border border-black bg-cream p-1.5 text-[10px]">
                                  {row.rawPdfText && (
                                    <div className="text-black/70">
                                      <strong>Raw PDF:</strong> {row.rawPdfText}
                                    </div>
                                  )}
                                  {row.ocrExtractedText && (
                                    <div>
                                      <strong>OCR ({row.ocrConfidence ?? '?'}%):</strong>{' '}
                                      {row.ocrExtractedText}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="border-r-2 border-black p-2 align-top text-center font-mono font-bold">
                              {row.sourcePage || 1}
                            </td>
                            <td className="p-2 align-top text-center">
                              <button
                                type="button"
                                aria-label={`Delete row ${idx + 1}`}
                                onClick={() => removeEntry(idx)}
                                className="inline-flex h-8 w-8 items-center justify-center border-2 border-black bg-neo-red text-white"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Separate Document Notes Section */}
              <div className="mt-6 border-2 border-black bg-cream p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold uppercase">
                    Extracted Document Notes ({documentNotes.length}) — Kept Separate From Papers
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDocumentNotes((p) => [...p, ''])}
                    className="border-2 border-black bg-white px-2.5 py-1 text-xs font-bold uppercase"
                  >
                    + Add Note
                  </button>
                </div>
                {documentNotes.length === 0 ? (
                  <p className="text-xs font-medium text-black/70">No special document notes detected.</p>
                ) : (
                  <div className="space-y-2">
                    {documentNotes.map((note, nIdx) => (
                      <div key={nIdx} className="flex gap-2">
                        <input
                          type="text"
                          aria-label={`Document note ${nIdx + 1}`}
                          value={note}
                          onChange={(e) =>
                            setDocumentNotes((p) =>
                              p.map((v, i) => (i === nIdx ? e.target.value : v))
                            )
                          }
                          className="neo-input text-xs"
                        />
                        <button
                          type="button"
                          aria-label={`Remove note ${nIdx + 1}`}
                          onClick={() =>
                            setDocumentNotes((p) => p.filter((_, i) => i !== nIdx))
                          }
                          className="border-2 border-black bg-neo-red px-2.5 text-white"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verification Confirmation & Dual Save Buttons */}
              <div className="mt-5 border-2 border-black bg-cream p-4">
                <label className="flex cursor-pointer items-start gap-3 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={verifiedChecked}
                    onChange={(e) => setVerifiedChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-black"
                  />
                  <span>
                    I have verified the extracted dates, timings, paper codes, descriptions, and
                    document notes against the original DU PDF.
                  </span>
                </label>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitDatesheet('draft')}
                  className="neo-btn bg-white text-xs text-black"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  SAVE AS DRAFT
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitDatesheet('published')}
                  className="neo-btn bg-neo-green text-xs text-black"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  VERIFY AND PUBLISH
                </button>
              </div>
            </section>
          </div>

          {/* Side-by-Side Original PDF Viewer */}
          {showSideBySidePdf && (
            <aside className="neo-card h-fit bg-white p-4 2xl:sticky 2xl:top-6 2xl:col-span-4">
              <div className="mb-3 flex items-center justify-between border-b-2 border-black pb-2">
                <h2 className="font-display text-sm font-bold uppercase">
                  Original PDF Reference
                </h2>
                <a
                  href={getPdfUrl(extractedPdf.originalPdfUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-extrabold uppercase underline"
                >
                  Open Tab
                </a>
              </div>
              <iframe
                title="Original uploaded DU datesheet PDF"
                src={getPdfUrl(extractedPdf.originalPdfUrl)}
                className="h-[680px] w-full border-2 border-black"
              />
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
