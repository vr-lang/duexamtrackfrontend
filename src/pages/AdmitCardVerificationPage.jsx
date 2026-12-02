import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { publicApi } from '../services/api';
import {
  CATEGORY_OPTIONS,
  SEMESTER_OPTIONS,
  extractErrorMessage
} from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import TimetableFlowStepper from '../components/TimetableFlowStepper';
import NeoBadge from '../components/NeoBadge';

const PAPER_TYPE_OPTIONS = ['DSC', 'DSE', 'SEC', 'GE', 'GEL', 'AEC', 'VAC', 'CORE', 'OTHER'];

export default function AdmitCardVerificationPage() {
  useDocumentTitle('Verify Admit Card Papers');
  const location = useLocation();
  const navigate = useNavigate();

  const initialExtracted = (() => {
    if (location.state?.extracted) return location.state.extracted;
    try {
      const saved = sessionStorage.getItem('du_admit_extracted');
      return saved ? JSON.parse(saved) : null;
    } catch (_e) {
      return null;
    }
  })();

  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const initialPapers =
    initialExtracted?.papers?.length > 0
      ? initialExtracted.papers
      : initialExtracted?.subjects || [];

  const [isEditing, setIsEditing] = useState(
    !initialExtracted || initialPapers.length === 0
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const studentDetails = initialExtracted?.studentDetails || {};

  const [form, setForm] = useState({
    courseId: studentDetails.courseId || initialExtracted?.courseId || '',
    programme: studentDetails.programme || initialExtracted?.courseName || '',
    programmeCode: studentDetails.programmeCode || '',
    mainSemester: studentDetails.mainTerm
      ? `Semester ${studentDetails.mainTerm}`
      : initialExtracted?.semester || 'Semester V',
    examinationSession:
      studentDetails.examinationSession || initialExtracted?.examinationSession || '',
    studentCategory: (() => {
      const t = String(studentDetails.examinationType || '').toUpperCase();
      if (t === 'SOL') return 'SOL';
      if (t === 'NCWEB') return 'NCWEB';
      if (t === 'REGULAR') return 'Regular';
      return '';
    })(),
    examinationType: studentDetails.examinationType || 'REGULAR',
    papers:
      initialPapers.length > 0
        ? initialPapers.map((p, idx) => ({
            serialNumber: p.serialNumber || idx + 1,
            paperCode: p.paperCode || '',
            paperName: p.paperName || p.subjectName || '',
            semester: p.semester || studentDetails.mainTerm || 5,
            paperType: p.paperType || 'DSC',
            needsManualVerification: Boolean(p.needsManualVerification),
            verificationWarning: p.verificationWarning || ''
          }))
        : [
            {
              serialNumber: 1,
              paperCode: '',
              paperName: '',
              semester: 5,
              paperType: 'DSC',
              needsManualVerification: false,
              verificationWarning: ''
            }
          ]
  });

  useEffect(() => {
    Promise.all([publicApi.getCourses(), publicApi.getSessions()])
      .then(([cRes, sRes]) => {
        setCourses(cRes.courses || []);
        setSessions(sRes.sessions || []);
      })
      .catch(() => {});
  }, []);

  if (!initialExtracted) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="neo-card bg-white p-8 text-center">
          <h1 className="font-display text-2xl font-bold uppercase">
            No Admit Card Data Found
          </h1>
          <p className="mt-2 text-sm font-medium text-black/80">
            Please upload your DU admit card first so we can extract your subjects and paper codes.
          </p>
          <Link to="/upload" className="neo-btn mt-6 bg-neo-yellow text-sm">
            Upload Admit Card
          </Link>
        </div>
      </div>
    );
  }

  const updatePaper = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.papers];
      next[index] = {
        ...next[index],
        [field]:
          field === 'paperCode'
            ? value.toUpperCase()
            : field === 'semester'
            ? Number(value) || ''
            : value,
        needsManualVerification:
          field === 'paperName' ? false : next[index].needsManualVerification
      };
      return { ...prev, papers: next };
    });
  };

  const addPaperRow = () => {
    setIsEditing(true);
    setForm((prev) => ({
      ...prev,
      papers: [
        ...prev.papers,
        {
          serialNumber: prev.papers.length + 1,
          paperCode: '',
          paperName: '',
          semester: studentDetails.mainTerm || 5,
          paperType: 'DSC',
          needsManualVerification: false,
          verificationWarning: ''
        }
      ]
    }));
  };

  const removePaperRow = (index) => {
    setForm((prev) => ({
      ...prev,
      papers: prev.papers
        .filter((_, idx) => idx !== index)
        .map((p, idx) => ({ ...p, serialNumber: idx + 1 }))
    }));
  };

  const handleConfirmPapers = async (e) => {
    e.preventDefault();
    setError('');

    const validPapers = form.papers
      .map((p, idx) => ({
        serialNumber: idx + 1,
        paperCode: String(p.paperCode || '').trim().toUpperCase(),
        paperName: String(p.paperName || '').trim(),
        semester: Number(p.semester) || null,
        paperType: String(p.paperType || '').toUpperCase().trim()
      }))
      .filter((p) => p.paperCode.length > 0);

    if (validPapers.length === 0) {
      setError('Please include at least one valid paper code before confirming.');
      setIsEditing(true);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        courseId: form.courseId || null,
        semester: form.mainSemester,
        examinationSession: form.examinationSession,
        studentCategory: form.studentCategory,
        papers: validPapers
      };

      const res = await publicApi.matchAdmitCard(payload);
      const timetableState = {
        timetable: res.timetable,
        matchRequest: payload
      };
      sessionStorage.setItem('du_timetable_result', JSON.stringify(timetableState));
      navigate('/timetable', { state: timetableState });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to match your papers with official datesheets.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCourseName =
    courses.find((c) => c._id === form.courseId)?.courseName ||
    form.programme ||
    'All / Auto-match';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <TimetableFlowStepper currentStep={2} />

      <form onSubmit={handleConfirmPapers} className="neo-card neo-hero-enter bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-5">
          <div>
            <NeoBadge variant="blue">STEP 2: VERIFY ADMIT CARD PAPERS</NeoBadge>
            <h1 className="mt-2 font-display text-[clamp(1.5rem,1.05rem+2vw,2.2rem)] font-bold uppercase tracking-tight">
              Verify Extracted Papers & Metadata
            </h1>
            <p className="mt-1.5 text-sm font-medium text-black/80">
              Review your programme, main semester, and each paper&apos;s individual semester and
              Unique Paper Code before generating your schedule. Personal PII is never retained.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`neo-btn text-xs ${isEditing ? 'bg-neo-purple' : 'bg-white'}`}
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              {isEditing ? 'LOCK REVIEW MODE' : 'EDIT DETAILS'}
            </button>
            <Link to="/upload" className="neo-btn bg-cream text-xs">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              UPLOAD AGAIN
            </Link>
          </div>
        </div>

        {/* Warnings */}
        {initialExtracted.warnings?.length > 0 && (
          <div className="mt-5 border-2 border-black bg-neo-yellow/40 p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <ul className="space-y-1 text-xs font-bold">
                {initialExtracted.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-5 border-[3px] border-black bg-neo-red p-4 text-white">
            <p className="font-display text-sm font-bold uppercase">{error}</p>
          </div>
        )}

        {/* Extracted Programme & Examination Details (No Personal PII) */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-2 border-black bg-cream p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="verify-course"
              className="mb-1.5 block font-display text-xs font-bold uppercase"
            >
              Course
            </label>
            {isEditing ? (
              <select
                id="verify-course"
                value={form.courseId}
                onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value }))}
                className="neo-input"
              >
                <option value="">All Courses (Auto)</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.courseName}
                  </option>
                ))}
              </select>
            ) : (
              <p className="border-2 border-black bg-white px-3 py-2.5 text-sm font-bold">
                {selectedCourseName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="verify-prog-code"
              className="mb-1.5 block font-display text-xs font-bold uppercase"
            >
              Programme Code
            </label>
            {isEditing ? (
              <input
                id="verify-prog-code"
                type="text"
                value={form.programmeCode}
                onChange={(e) => setForm((p) => ({ ...p, programmeCode: e.target.value }))}
                placeholder="e.g. 22503"
                className="neo-input font-mono"
              />
            ) : (
              <p className="border-2 border-black bg-white px-3 py-2.5 font-mono text-sm font-bold">
                {form.programmeCode || '—'}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="verify-semester"
              className="mb-1.5 block font-display text-xs font-bold uppercase"
            >
              Main Semester
            </label>
            {isEditing ? (
              <select
                id="verify-semester"
                value={form.mainSemester}
                onChange={(e) => setForm((p) => ({ ...p, mainSemester: e.target.value }))}
                className="neo-input"
              >
                {SEMESTER_OPTIONS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            ) : (
              <p className="border-2 border-black bg-white px-3 py-2.5 text-sm font-bold">
                {form.mainSemester || '—'}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="verify-session"
              className="mb-1.5 block font-display text-xs font-bold uppercase"
            >
              Examination Session
            </label>
            {isEditing ? (
              <input
                id="verify-session"
                type="text"
                list="du-sessions-datalist"
                value={form.examinationSession}
                onChange={(e) => setForm((p) => ({ ...p, examinationSession: e.target.value }))}
                placeholder="e.g. Nov-Dec 2026"
                className="neo-input"
              />
            ) : (
              <p className="border-2 border-black bg-white px-3 py-2.5 text-sm font-bold">
                {form.examinationSession || 'Any Active Session'}
              </p>
            )}
            <datalist id="du-sessions-datalist">
              {Array.from(new Set(sessions.map((s) => s.sessionName))).map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="verify-category"
              className="mb-1.5 block font-display text-xs font-bold uppercase"
            >
              Examination Type
            </label>
            {isEditing ? (
              <select
                id="verify-category"
                value={form.studentCategory}
                onChange={(e) => setForm((p) => ({ ...p, studentCategory: e.target.value }))}
                className="neo-input"
              >
                <option value="">Any ({form.examinationType || 'All'})</option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            ) : (
              <p className="border-2 border-black bg-white px-3 py-2.5 text-sm font-bold">
                {form.examinationType || form.studentCategory || 'Regular'}
              </p>
            )}
          </div>
        </div>

        {/* Extracted Papers Table: S.No. | Paper Code | Subject | Semester | Type */}
        <div className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold uppercase">
              Extracted Examination Papers ({form.papers.length})
            </h2>
            <button
              type="button"
              onClick={addPaperRow}
              className="neo-btn bg-neo-green px-3.5 py-2 text-xs text-black"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Paper
            </button>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admit-verify-table-caption"
            className="neo-table-wrap border-[3px] border-black"
          >
            <table className="neo-responsive-table w-full min-w-[760px] border-collapse text-left text-xs">
              <caption id="admit-verify-table-caption" className="visually-hidden">
                Extracted papers from DU admit card for verification
              </caption>
              <thead className="border-b-[3px] border-black bg-neo-purple">
                <tr className="font-display uppercase">
                  <th scope="col" className="border-r-2 border-black px-3 py-3">
                    S.No.
                  </th>
                  <th scope="col" className="border-r-2 border-black px-3 py-3">
                    Paper Code
                  </th>
                  <th scope="col" className="border-r-2 border-black px-3 py-3">
                    Subject
                  </th>
                  <th scope="col" className="border-r-2 border-black px-3 py-3">
                    Semester
                  </th>
                  <th scope="col" className="border-r-2 border-black px-3 py-3">
                    Type
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {form.papers.map((paper, index) => (
                  <tr
                    key={index}
                    className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                      paper.needsManualVerification ? 'bg-neo-yellow/25' : 'bg-white'
                    }`}
                  >
                    <td data-label="S.No." className="border-r-2 border-black px-3 py-2.5 font-mono font-bold">
                      {paper.serialNumber || index + 1}
                    </td>
                    <td data-label="Paper Code" className="border-r-2 border-black p-2">
                      <input
                        type="text"
                        required
                        disabled={!isEditing}
                        aria-label={`Paper code row ${index + 1}`}
                        value={paper.paperCode}
                        onChange={(e) => updatePaper(index, 'paperCode', e.target.value)}
                        placeholder="e.g. 2412093501"
                        className="w-full border-2 border-black px-2 py-1.5 font-mono font-bold uppercase disabled:bg-cream"
                      />
                    </td>
                    <td data-label="Subject" className="border-r-2 border-black p-2">
                      <input
                        type="text"
                        disabled={!isEditing}
                        aria-label={`Subject name row ${index + 1}`}
                        value={paper.paperName}
                        onChange={(e) => updatePaper(index, 'paperName', e.target.value)}
                        placeholder="Paper Title"
                        className="w-full border-2 border-black px-2 py-1.5 font-semibold disabled:bg-cream"
                      />
                      {paper.needsManualVerification && paper.verificationWarning && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-black">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-neo-red" aria-hidden="true" />
                          <span>{paper.verificationWarning}</span>
                        </p>
                      )}
                    </td>
                    <td data-label="Semester" className="border-r-2 border-black p-2">
                      <input
                        type="number"
                        min={1}
                        max={8}
                        required
                        disabled={!isEditing}
                        aria-label={`Semester row ${index + 1}`}
                        value={paper.semester ?? ''}
                        onChange={(e) => updatePaper(index, 'semester', e.target.value)}
                        className="w-full border-2 border-black px-2 py-1.5 font-mono font-bold disabled:bg-cream sm:w-20"
                      />
                    </td>
                    <td data-label="Type" className="border-r-2 border-black p-2">
                      <select
                        disabled={!isEditing}
                        aria-label={`Paper type row ${index + 1}`}
                        value={
                          PAPER_TYPE_OPTIONS.includes(paper.paperType)
                            ? paper.paperType
                            : 'OTHER'
                        }
                        onChange={(e) => updatePaper(index, 'paperType', e.target.value)}
                        className="w-full border-2 border-black bg-white px-2 py-1.5 font-bold uppercase disabled:bg-cream sm:w-24"
                      >
                        {PAPER_TYPE_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Action" className="p-2 sm:text-center">
                      <button
                        type="button"
                        aria-label={`Remove paper ${index + 1}`}
                        disabled={form.papers.length <= 1}
                        onClick={() => removePaperRow(index)}
                        className="inline-flex h-8 w-8 items-center justify-center border-2 border-black bg-neo-red text-white disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t-[3px] border-black pt-6">
          <Link to="/upload" className="neo-btn bg-white text-sm text-black">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            UPLOAD AGAIN
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="neo-btn bg-neo-yellow px-7 py-3.5 text-sm text-black"
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>{submitting ? 'Matching Datesheets...' : 'CONFIRM PAPERS'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
