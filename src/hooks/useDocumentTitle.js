import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | DU Exam Tracker` : 'DU Exam Tracker — Your Exams. Your Dates. All In One Place.';
  }, [title]);
}
