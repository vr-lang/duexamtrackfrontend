import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Download, FileText, History, RefreshCw } from 'lucide-react';
import { publicApi } from '../services/api';
import { extractErrorMessage, formatDate, getDatesheetApiPdfUrl } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

export default function IndividualDatesheetPage() {
  const { id } = useParams();
  const [datesheet, setDatesheet] = useState(null);
  const [examinations, setExaminations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useDocumentTitle(datesheet?.title || 'Datesheet Details');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getDatesheetById(id)
      .then((res) => {
        if (!active) return;
        setDatesheet(res.datesheet);
        setExaminations(res.examinations || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractErrorMessage(err, 'Datesheet not found or not yet published.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="neo-card h-80 animate-pulse bg-white p-8" />
      </div>
    );
  }

  if (error || !datesheet) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="neo-card bg-white p-8 text-center">
          <h1 className="font-display text-2xl font-bold uppercase">Datesheet Unavailable</h1>
          <p className="mt-2 text-sm font-medium text-black/80">{error}</p>
          <Link to="/datesheets" className="neo-btn mt-6 bg-neo-yellow text-xs">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Datesheet Library
          </Link>
        </div>
      </div>
    );
  }

  const inlinePdfUrl = getDatesheetApiPdfUrl(datesheet._id, false);
  const downloadPdfUrl = getDatesheetApiPdfUrl(datesheet._id, true);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-5">
        <Link to="/datesheets" className="neo-btn bg-white px-4 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Datesheet Library
        </Link>
      </div>

      {/* Header Card */}
      <section className="neo-card neo-hero-enter bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-[3px] border-black pb-5">
          <div className="max-w-3xl min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {datesheet.isRevised && (
                <NeoBadge variant="red">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  REVISED • VERSION {datesheet.revisionNumber || 2}
                </NeoBadge>
              )}
              <NeoBadge variant="blue">{datesheet.studentCategory}</NeoBadge>
              <NeoBadge variant="green">{datesheet.status}</NeoBadge>
            </div>

            <h1 className="break-words font-display text-2xl font-bold uppercase leading-tight sm:text-3xl">
              {datesheet.title}
            </h1>
          </div>

          <a
            href={downloadPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="neo-btn w-full bg-neo-yellow text-xs text-black sm:w-auto"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Original PDF
          </a>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="neo-box-hover border-2 border-black bg-cream p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Course</dt>
            <dd className="mt-1 font-bold">{datesheet.courseId?.courseName || '—'}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Semester</dt>
            <dd className="mt-1 font-bold">{datesheet.semester}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Session</dt>
            <dd className="mt-1 font-bold">{datesheet.examinationSession}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Academic Year</dt>
            <dd className="mt-1 font-bold">{datesheet.academicYear}</dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-cream p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Published On</dt>
            <dd className="mt-1 inline-flex items-center gap-1 font-bold">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(datesheet.publicationDate)}
            </dd>
          </div>
          <div className="neo-box-hover border-2 border-black bg-neo-yellow/40 p-3">
            <dt className="text-[11px] font-extrabold uppercase text-black/65">Last Updated</dt>
            <dd className="mt-1 inline-flex items-center gap-1 font-bold">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(datesheet.lastUpdated)}
            </dd>
          </div>
        </dl>

        {/* Extracted Verified Schedule Table */}
        <ScrollReveal className="mt-8">
          <h2 className="mb-3 font-display text-xl font-bold uppercase">
            Verified Examination Schedule ({examinations.length} Papers)
          </h2>

          {examinations.length === 0 ? (
            <div className="border-2 border-black bg-cream p-5 text-sm font-semibold">
              No individual paper entries stored yet. View or download the official PDF below.
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="datesheet-papers-caption"
              className="neo-table-wrap border-[3px] border-black"
            >
              <table className="neo-responsive-table w-full min-w-[680px] border-collapse text-left text-sm">
                <caption id="datesheet-papers-caption" className="visually-hidden">
                  Verified examination entries for {datesheet.title}
                </caption>
                <thead className="border-b-[3px] border-black bg-neo-purple">
                  <tr className="font-display text-xs font-bold uppercase">
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Date
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Day
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Paper Code
                    </th>
                    <th scope="col" className="border-r-2 border-black px-4 py-3">
                      Subject Name
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Timing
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
                      <td data-label="Date" className="border-r-2 border-black px-4 py-3 font-bold">
                        {formatDate(ex.examinationDate)}
                      </td>
                      <td data-label="Day" className="border-r-2 border-black px-4 py-3 font-semibold">
                        {ex.examinationDay}
                      </td>
                      <td data-label="Paper Code" className="border-r-2 border-black px-4 py-3 font-mono font-bold">
                        {ex.paperCode}
                      </td>
                      <td data-label="Subject" className="border-r-2 border-black px-4 py-3 font-bold">
                        {ex.description || ex.subjectName}
                        {ex.subject && (
                          <div className="text-xs font-semibold text-black/65">
                            {ex.subject} • Sem {ex.semester}
                          </div>
                        )}
                      </td>
                      <td data-label="Timing" className="px-4 py-3 font-mono text-xs font-bold">
                        {ex.startTime || ex.examinationStartTime} – {ex.endTime || ex.examinationEndTime}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ScrollReveal>

        {/* Official Document Notes (Separate from Examination Rows) */}
        {datesheet.documentNotes?.length > 0 && (
          <div className="mt-6 border-[3px] border-black bg-neo-yellow/35 p-5">
            <h2 className="font-display text-base font-bold uppercase">
              Important Notes & Exceptions from Official PDF
            </h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm font-semibold">
              {datesheet.documentNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Official PDF Preview */}
        <ScrollReveal className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold uppercase">Official PDF Preview</h2>
            <a
              href={inlinePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-extrabold uppercase underline decoration-2 underline-offset-4"
            >
              Open PDF in New Tab
            </a>
          </div>
          <div className="border-[3px] border-black bg-cream">
            <iframe
              title={`Official PDF preview for ${datesheet.title}`}
              src={inlinePdfUrl}
              loading="lazy"
              className="h-[360px] w-full sm:h-[480px] lg:h-[580px]"
            />
          </div>
        </ScrollReveal>

        {/* Revision History */}
        {datesheet.revisionHistory?.length > 0 && (
          <div className="mt-8 border-2 border-black bg-cream p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase">
              <History className="h-4 w-4" aria-hidden="true" />
              Revision History
            </h2>
            <ul className="mt-3 space-y-2">
              {[...datesheet.revisionHistory]
                .sort((a, b) => b.revisionNumber - a.revisionNumber)
                .map((rev) => (
                  <li
                    key={rev.revisionNumber}
                    className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="mr-2 font-display font-bold uppercase">
                        Revision #{rev.revisionNumber}
                      </span>
                      <span className="font-medium text-black/80">{rev.note || 'Updated'}</span>
                    </div>
                    <span className="font-mono font-bold">{formatDate(rev.updatedAt)}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
