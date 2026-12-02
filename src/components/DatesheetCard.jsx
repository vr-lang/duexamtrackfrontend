import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Download, Eye, FileText, RefreshCw } from 'lucide-react';
import NeoBadge from './NeoBadge';
import { formatDate, getDatesheetApiPdfUrl } from '../utils/format';

function DatesheetCard({ datesheet, accentClass = 'bg-white' }) {
  const courseName = datesheet.courseId?.courseName || 'Delhi University';

  return (
    <article
      style={{ '--neo-hover-bg': '#FFF4B8' }}
      className={`neo-card neo-box-hover flex min-w-0 flex-col justify-between p-4 sm:p-5 ${accentClass}`}
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <NeoBadge variant="blue">{datesheet.studentCategory || 'Regular'}</NeoBadge>
            <NeoBadge variant="green">{datesheet.status || 'published'}</NeoBadge>
            {datesheet.isRevised && (
              <NeoBadge variant="red">
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                REVISED (REV {datesheet.revisionNumber || 2})
              </NeoBadge>
            )}
          </div>
          <span className="font-mono text-xs font-bold uppercase text-black/75">
            {datesheet.academicYear}
          </span>
        </div>

        <h3 className="break-words font-display text-base font-bold uppercase leading-snug text-black sm:text-lg">
          {datesheet.title}
        </h3>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t-2 border-black pt-3 text-xs">
          <div>
            <dt className="font-bold uppercase text-black/65">Course</dt>
            <dd className="font-bold text-black">{courseName}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-black/65">Semester</dt>
            <dd className="font-bold text-black">{datesheet.semester}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-black/65">Session</dt>
            <dd className="font-bold text-black">{datesheet.examinationSession}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-black/65">Type</dt>
            <dd className="font-bold text-black">{datesheet.examinationType}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-black/65">Published</dt>
            <dd className="inline-flex items-center gap-1 font-semibold text-black">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {formatDate(datesheet.publicationDate)}
            </dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-black/65">Last Updated</dt>
            <dd className="inline-flex items-center gap-1 font-semibold text-black">
              <FileText className="h-3 w-3" aria-hidden="true" />
              {formatDate(datesheet.lastUpdated)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 border-t-2 border-black pt-4 sm:flex-row sm:flex-wrap">
        <Link
          to={`/datesheets/${datesheet._id}`}
          className="neo-btn w-full bg-neo-yellow text-xs text-black sm:w-auto sm:flex-1"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          View Datesheet
        </Link>
        <a
          href={getDatesheetApiPdfUrl(datesheet._id, true)}
          target="_blank"
          rel="noopener noreferrer"
          className="neo-btn w-full bg-white text-xs text-black sm:w-auto"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download PDF
        </a>
      </div>
    </article>
  );
}

export default memo(DatesheetCard);
