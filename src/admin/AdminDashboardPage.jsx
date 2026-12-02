import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileUp,
  Layers,
  ScanLine
} from 'lucide-react';
import { adminApi } from '../services/api';
import { formatDate } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import NeoBadge from '../components/NeoBadge';
import ScrollReveal from '../components/ScrollReveal';

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="neo-card h-24 animate-pulse bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="neo-card h-28 animate-pulse bg-white" />
          ))}
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const statCards = [
    {
      label: 'Admit Cards Tested',
      value: stats.totalAdmitCardsTested ?? 0,
      bg: 'bg-neo-yellow',
      icon: ScanLine,
      subtext: `${stats.totalTimetablesGenerated ?? 0} timetable(s) generated${
        stats.lastAdmitCardTestedAt ? ` • Last: ${formatDate(stats.lastAdmitCardTestedAt)}` : ''
      }`
    },
    { label: 'Total Datesheets', value: stats.totalDatesheets ?? 0, bg: 'bg-white', icon: FileSpreadsheet },
    { label: 'Published Datesheets', value: stats.publishedDatesheets ?? 0, bg: 'bg-neo-green', icon: CheckCircle2 },
    { label: 'Total Courses', value: stats.totalCourses ?? 0, bg: 'bg-neo-purple', icon: Layers },
    { label: 'Total Subjects / Papers', value: stats.totalSubjects ?? 0, bg: 'bg-neo-blue', icon: BookOpen },
    { label: 'Recent Uploads (7d)', value: stats.recentUploadsCount ?? 0, bg: 'bg-neo-pink', icon: Clock }
  ];

  return (
    <div className="space-y-8">
      <div className="neo-card neo-hero-enter flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6">
        <div>
          <NeoBadge variant="purple">ADMIN CONTROL ROOM</NeoBadge>
          <h1 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
            Admin Dashboard
          </h1>
        </div>
        <Link to="/admin/upload" className="neo-btn w-full bg-neo-yellow text-xs sm:w-auto">
          <FileUp className="h-4 w-4" aria-hidden="true" />
          Quick Upload Datesheet
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <ScrollReveal key={card.label} variant="pop" delay={idx * 45} className="flex">
              <div className={`neo-card neo-box-hover w-full p-5 ${card.bg}`}>
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase">{card.label}</span>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-4xl font-bold">{card.value}</p>
                {card.subtext && (
                  <p className="mt-1.5 text-[11px] font-bold text-black/75">{card.subtext}</p>
                )}
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Recent Uploads & Recently Updated */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ScrollReveal as="section" variant="left" className="neo-card bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b-2 border-black pb-3">
            <h2 className="font-display text-lg font-bold uppercase">Recent Datesheet Uploads</h2>
            <Link to="/admin/datesheets" className="text-xs font-extrabold uppercase underline">
              Manage All
            </Link>
          </div>
          {data?.recentUploads?.length ? (
            <ul className="space-y-3">
              {data.recentUploads.map((ds) => (
                <li
                  key={ds._id}
                  className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-cream p-3 text-xs"
                >
                  <div>
                    <p className="font-display text-sm font-bold uppercase">{ds.title}</p>
                    <p className="font-semibold text-black/75">
                      {ds.courseId?.courseName} • {ds.semester} • {ds.studentCategory}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <NeoBadge variant={ds.status === 'published' ? 'green' : 'yellow'}>
                      {ds.status}
                    </NeoBadge>
                    <span className="font-mono font-bold">{formatDate(ds.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm font-semibold text-black/70">No datesheets uploaded yet.</p>
          )}
        </ScrollReveal>

        <ScrollReveal as="section" variant="right" className="neo-card bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b-2 border-black pb-3">
            <h2 className="font-display text-lg font-bold uppercase">Recently Updated Datesheets</h2>
            <Link to="/admin/datesheets" className="text-xs font-extrabold uppercase underline">
              View All
            </Link>
          </div>
          {data?.recentlyUpdated?.length ? (
            <ul className="space-y-3">
              {data.recentlyUpdated.map((ds) => (
                <li
                  key={ds._id}
                  className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-cream p-3 text-xs"
                >
                  <div>
                    <p className="font-display text-sm font-bold uppercase">{ds.title}</p>
                    <p className="font-semibold text-black/75">
                      Rev #{ds.revisionNumber} • {ds.examinationSession}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ds.isRevised && <NeoBadge variant="red">REVISED</NeoBadge>}
                    <span className="font-mono font-bold">{formatDate(ds.lastUpdated)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm font-semibold text-black/70">No recent updates.</p>
          )}
        </ScrollReveal>
      </div>

      {/* Recent Admin Activity */}
      <ScrollReveal as="section" className="neo-card bg-white p-5">
        <h2 className="mb-4 flex items-center gap-2 border-b-2 border-black pb-3 font-display text-lg font-bold uppercase">
          <Activity className="h-5 w-5" aria-hidden="true" />
          Recent Admin Activity
        </h2>
        {data?.recentActivity?.length ? (
          <ul className="divide-y-2 divide-black border-2 border-black">
            {data.recentActivity.map((act) => (
              <li
                key={act._id}
                className="flex flex-wrap items-center justify-between gap-2 bg-cream px-4 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <NeoBadge variant="blue">{act.action}</NeoBadge>
                  <span className="font-bold">{act.targetTitle}</span>
                  {act.details && <span className="text-black/70">({act.details})</span>}
                </div>
                <span className="font-mono font-semibold text-black/75">
                  {act.adminEmail} • {formatDate(act.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-semibold text-black/70">No admin activity recorded yet.</p>
        )}
      </ScrollReveal>
    </div>
  );
}
