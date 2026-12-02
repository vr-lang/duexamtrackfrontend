import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Download,
  ExternalLink,
  Printer,
  Upload
} from 'lucide-react';
import { publicApi } from '../services/api';
import { extractErrorMessage, formatDate, getDatesheetApiPdfUrl } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import TimetableFlowStepper from '../components/TimetableFlowStepper';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

export default function PersonalizedTimetablePage() {
  useDocumentTitle('Personalized Exam Timetable');
  const location = useLocation();

  const savedState = (() => {
    if (location.state?.timetable) return location.state;
    try {
      const raw = sessionStorage.getItem('du_timetable_result');
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  })();

  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

  if (!savedState?.timetable) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="neo-card bg-white p-8 text-center">
          <h1 className="font-display text-2xl font-bold uppercase">
            No Generated Timetable Found
          </h1>
          <p className="mt-2 text-sm font-medium text-black/80">
            Upload your DU admit card and verify your paper codes to generate your personalized
            examination schedule.
          </p>
          <Link to="/upload" className="neo-btn mt-6 bg-neo-yellow text-sm">
            Upload Admit Card
          </Link>
        </div>
      </div>
    );
  }

  const { timetable, matchRequest } = savedState;
  const nextExam = timetable.matchedPapers?.find((p) => p.isNextUpcoming);

  const handleDownloadPdf = async () => {
    setPdfError('');
    setDownloadingPdf(true);
    try {
      const fallbackPapers = [
        ...(timetable.matchedPapers || []),
        ...(timetable.unmatchedPapers || [])
      ].map((p) => ({
        paperCode: p.paperCode,
        paperName: p.subjectName || p.paperName || '',
        semester: p.semester || null,
        paperType: p.paperType || p.examinationType || ''
      }));

      const payload =
        matchRequest && Array.isArray(matchRequest.papers) && matchRequest.papers.length > 0
          ? matchRequest
          : {
              courseId: timetable.courseId || null,
              semester: timetable.semester || '',
              examinationSession: timetable.examinationSession || '',
              studentCategory: timetable.studentCategory || '',
              papers: fallbackPapers
            };

      const rawResponse = await publicApi.generateTimetablePdf(payload);
      const pdfBlob =
        rawResponse instanceof Blob
          ? rawResponse
          : new Blob([rawResponse], { type: 'application/pdf' });

      if (pdfBlob.size === 0) {
        throw new Error('Server returned an empty PDF document.');
      }

      const header = await pdfBlob.slice(0, 5).text();
      if (header !== '%PDF-') {
        let parsedMessage = 'Generated file was not a valid PDF document.';
        try {
          const textBody = await pdfBlob.text();
          const parsed = JSON.parse(textBody);
          if (parsed?.message) parsedMessage = parsed.message;
        } catch (_parseErr) {
          // keep default message
        }
        throw new Error(parsedMessage);
      }

      const url = window.URL.createObjectURL(
        pdfBlob.type === 'application/pdf'
          ? pdfBlob
          : new Blob([pdfBlob], { type: 'application/pdf' })
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'du-personalized-timetable.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setPdfError(extractErrorMessage(err, 'Could not download timetable PDF.'));
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <TimetableFlowStepper currentStep={3} />

      {/* Summary & Action Header */}
      <section className="neo-card neo-hero-enter bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-5">
          <div>
            <NeoBadge variant="green">VERIFIED SCHEDULE</NeoBadge>
            <h1 className="mt-2 font-display text-[clamp(1.5rem,1.05rem+2vw,2.25rem)] font-bold uppercase tracking-tight">
              Your Personalized Exam Timetable
            </h1>
            <p className="mt-1 text-sm font-semibold text-black/75">
              All examination dates and timings are matched strictly from verified DU datesheets.
            </p>
          </div>

          <div className="no-print flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="neo-btn w-full bg-neo-yellow text-xs text-black sm:w-auto"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {downloadingPdf ? 'Generating PDF...' : 'Download Timetable PDF'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="neo-btn w-full bg-neo-blue text-xs text-black sm:w-auto"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print Timetable
            </button>
          </div>
        </div>

        {pdfError && (
          <div role="alert" className="mt-4 border-2 border-black bg-neo-red p-3 text-xs font-bold text-white">
            {pdfError}
          </div>
        )}

        {/* Metadata Summary Cards */}
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="neo-box-hover border-2 border-black bg-cream p-3.5">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Course</dt>
            <dd className="mt-1 break-words font-display text-sm font-bold uppercase">{timetable.course}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3.5">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Semester</dt>
            <dd className="mt-1 font-display text-sm font-bold uppercase">{timetable.semester}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3.5">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Session</dt>
            <dd className="mt-1 font-display text-sm font-bold uppercase">
              {timetable.examinationSession}
            </dd>
          </div>
          <div style={{ '--neo-hover-bg': '#B88AF5' }} className="neo-box-hover border-2 border-black bg-neo-purple/40 p-3.5">
            <dt className="text-[11px] font-extrabold uppercase text-black/75">Total Papers</dt>
            <dd className="mt-1 font-display text-2xl font-bold">{timetable.totalPapers}</dd>
          </div>
          <div style={{ '--neo-hover-bg': '#42B9E9' }} className="neo-box-hover border-2 border-black bg-neo-green p-3.5 sm:col-span-3 lg:col-span-1">
            <dt className="text-[11px] font-extrabold uppercase text-black/75">Matched Papers</dt>
            <dd className="mt-1 font-display text-2xl font-bold">{timetable.matchedCount}</dd>
          </div>
        </dl>

        {/* Conflict Warning */}
        {timetable.hasConflicts && (
          <div
            role="alert"
            className="mt-6 border-[3px] border-black bg-neo-red p-4 text-white shadow-neo-sm"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-bold uppercase">
                  Schedule Conflict Detected Across Official Datesheets
                </h2>
                <p className="mt-1 text-xs font-medium">
                  Two active published datesheets list different dates or timings for at least one
                  paper code. Both official options are shown below so you can verify with your
                  college/department.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Upcoming Exam Highlight */}
        {nextExam && (
          <ScrollReveal variant="pop" className="neo-card-sm neo-box-hover mt-6 bg-neo-yellow p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider">
                    Next Upcoming Examination
                  </span>
                </div>
                <h2 className="mt-1 break-words font-display text-xl font-bold uppercase sm:text-2xl">
                  {nextExam.subjectName}
                </h2>
                <p className="mt-1 font-mono text-xs font-bold">
                  PAPER CODE: {nextExam.paperCode} • {nextExam.examinationType}
                </p>
              </div>

              <div className="w-full border-2 border-black bg-white px-4 py-3 text-left sm:w-auto sm:text-right">
                <p className="font-display text-base font-bold uppercase sm:text-lg">
                  {formatDate(nextExam.examinationDate)} ({nextExam.examinationDay})
                </p>
                <p className="font-mono text-xs font-bold">
                  {nextExam.examinationStartTime} – {nextExam.examinationEndTime}
                </p>
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* Chronological Matched Table */}
        <ScrollReveal className="mt-8">
          <h2 className="mb-3 font-display text-xl font-bold uppercase">
            Matched Examination Schedule (Chronological)
          </h2>

          {timetable.matchedPapers?.length === 0 ? (
            <div className="border-2 border-black bg-cream p-6 text-center">
              <p className="font-display text-base font-bold uppercase">
                No papers matched published datesheets for the selected course/semester/session.
              </p>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="matched-timetable-caption"
              className="neo-table-wrap border-[3px] border-black"
            >
              <table className="neo-responsive-table w-full min-w-[760px] border-collapse text-left text-sm">
                <caption id="matched-timetable-caption" className="visually-hidden">
                  Personalized chronological examination timetable
                </caption>
                <thead className="border-b-[3px] border-black bg-neo-purple">
                  <tr className="font-display text-xs font-bold uppercase">
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Exam Date & Day
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Paper Code
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Subject
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Sem / Type
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Start – End Time
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Source Datesheet
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.matchedPapers.map((exam) => (
                    <tr
                      key={`${exam.paperCode}-${exam.examinationId}`}
                      className={`neo-row-hover border-b-2 border-black last:border-b-0 ${
                        exam.isNextUpcoming ? 'bg-neo-yellow/45' : 'bg-white'
                      }`}
                    >
                      <td data-label="Date & Day" className="border-r-2 border-black px-4 py-3.5 align-top">
                        <div className="font-display font-bold">
                          {formatDate(exam.examinationDate)}
                        </div>
                        <div className="text-xs font-bold uppercase text-black/70">
                          {exam.examinationDay}
                        </div>
                      </td>
                      <td data-label="Paper Code" className="border-r-2 border-black px-4 py-3.5 align-top font-mono font-bold">
                        {exam.paperCode}
                      </td>
                      <td data-label="Subject" className="border-r-2 border-black px-4 py-3.5 align-top">
                        <div className="font-bold">{exam.subjectName}</div>
                        {exam.hasConflict && (
                          <div className="mt-2 space-y-1 border-2 border-black bg-neo-red/15 p-2 text-xs">
                            <p className="font-bold text-neo-red">Conflicting Datesheets:</p>
                            {exam.conflictingOptions.map((opt, idx) => (
                              <p key={idx} className="font-medium">
                                • {formatDate(opt.examinationDate)} ({opt.examinationStartTime}–
                                {opt.examinationEndTime}) — {opt.datesheetTitle}
                              </p>
                            ))}
                          </div>
                        )}
                      </td>
                      <td data-label="Sem / Type" className="border-r-2 border-black px-4 py-3.5 align-top text-xs font-bold">
                        <div>{exam.semester ? `Sem ${exam.semester}` : '—'}</div>
                        <div className="text-black/70">{exam.paperType || exam.examinationType}</div>
                      </td>
                      <td data-label="Time" className="border-r-2 border-black px-4 py-3.5 align-top font-mono text-xs font-bold">
                        {exam.startTime || exam.examinationStartTime} –{' '}
                        {exam.endTime || exam.examinationEndTime}
                      </td>
                      <td data-label="Status" className="border-r-2 border-black px-4 py-3.5 align-top">
                        {exam.hasConflict ? (
                          <NeoBadge variant="red">CONFLICT</NeoBadge>
                        ) : exam.isNextUpcoming ? (
                          <NeoBadge variant="yellow">NEXT UPCOMING</NeoBadge>
                        ) : (
                          <NeoBadge variant={exam.status === 'Completed' ? 'cream' : 'green'}>
                            {exam.status}
                          </NeoBadge>
                        )}
                      </td>
                      <td data-label="Source" className="px-4 py-3.5 align-top text-xs">
                        <Link
                          to={`/datesheets/${exam.sourceDatesheet.datesheetId}`}
                          className="font-bold underline decoration-2 underline-offset-2 hover:bg-neo-yellow"
                        >
                          {exam.sourceDatesheet.title}
                        </Link>
                        <div className="mt-1 text-black/70">
                          Updated: {formatDate(exam.sourceDatesheet.lastUpdated)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ScrollReveal>

        {/* Unmatched Papers Section */}
        {timetable.unmatchedPapers?.length > 0 && (
          <ScrollReveal className="mt-8 border-[3px] border-black bg-cream">
            <div className="border-b-[3px] border-black bg-neo-red px-4 py-3 text-white">
              <h2 className="font-display text-base font-bold uppercase">
                Unmatched Papers ({timetable.unmatchedPapers.length})
              </h2>
            </div>
            <ul className="divide-y-2 divide-black">
              {timetable.unmatchedPapers.map((item) => (
                <li
                  key={item.paperCode}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div>
                    <span className="mr-3 border-2 border-black bg-white px-2 py-0.5 font-mono text-xs font-bold">
                      {item.paperCode}
                    </span>
                    <span className="font-bold">{item.subjectName}</span>
                    {(item.semester || item.paperType) && (
                      <span className="ml-2 text-xs font-semibold text-black/70">
                        ({item.semester ? `Sem ${item.semester}` : ''}{item.semester && item.paperType ? ' • ' : ''}{item.paperType || ''})
                      </span>
                    )}
                  </div>
                  <span className="font-display text-xs font-bold uppercase text-neo-red">
                    {item.message || 'EXAM DATE NOT FOUND – PLEASE CHECK WITH THE OFFICIAL DU DATE SHEET.'}
                  </span>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        )}

        {/* Source Datesheets Box */}
        {timetable.sourceDatesheets?.length > 0 && (
          <div className="mt-8 border-2 border-black bg-cream p-5">
            <h2 className="font-display text-base font-bold uppercase">
              Source Official Datesheets Used
            </h2>
            <ul className="mt-3 space-y-2.5">
              {timetable.sourceDatesheets.map((src) => (
                <li
                  key={src.datesheetId}
                  className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-white p-3 text-xs"
                >
                  <div>
                    <p className="font-display text-sm font-bold uppercase">{src.title}</p>
                    <p className="mt-0.5 font-semibold text-black/75">
                      Category: {src.studentCategory} • Revision #{src.revisionNumber} • Last
                      Updated: {formatDate(src.lastUpdated)}
                    </p>
                  </div>
                  <div className="no-print flex gap-2">
                    <Link
                      to={`/datesheets/${src.datesheetId}`}
                      className="neo-btn bg-neo-blue px-3 py-1.5 text-xs"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </Link>
                    <a
                      href={getDatesheetApiPdfUrl(src.datesheetId, true)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="neo-btn bg-white px-3 py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      PDF
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="no-print mt-8 flex flex-wrap justify-between gap-3 border-t-[3px] border-black pt-6">
          <Link to="/" className="neo-btn bg-white text-xs text-black">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
          <Link to="/upload" className="neo-btn bg-neo-purple text-xs text-black">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Upload Another Admit Card
          </Link>
        </div>
      </section>
    </div>
  );
}
