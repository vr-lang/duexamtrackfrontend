import { BACKEND_ORIGIN } from '../services/api';

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export function toInputDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function getPdfUrl(relativeOrFullUrl) {
  if (!relativeOrFullUrl) return '';
  if (/^https?:\/\//i.test(relativeOrFullUrl)) return relativeOrFullUrl;
  return `${BACKEND_ORIGIN}${relativeOrFullUrl.startsWith('/') ? '' : '/'}${relativeOrFullUrl}`;
}

export function getDatesheetApiPdfUrl(datesheetId, download = false) {
  return `${BACKEND_ORIGIN}/api/datesheets/${datesheetId}/pdf${download ? '?download=true' : ''}`;
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export const SEMESTER_OPTIONS = [
  'Semester I',
  'Semester II',
  'Semester III',
  'Semester IV',
  'Semester V',
  'Semester VI',
  'Semester VII',
  'Semester VIII'
];

export const CATEGORY_OPTIONS = ['Regular', 'SOL', 'NCWEB'];

export const EXAM_TYPE_OPTIONS = ['Theory', 'Practical', 'NEP-UGCF', 'CBCS', 'Annual', 'Backlog'];

export const ACCENT_SWATCHES = [
  { label: 'Yellow', hex: '#FFD426' },
  { label: 'Purple', hex: '#B88AF5' },
  { label: 'Blue', hex: '#42B9E9' },
  { label: 'Green', hex: '#39D58B' },
  { label: 'Pink', hex: '#F17AB5' },
  { label: 'Red', hex: '#F45145' }
];
