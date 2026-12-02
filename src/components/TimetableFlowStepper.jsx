import { CheckCircle2 } from 'lucide-react';

const STEPS = [
  { num: 1, label: 'Upload Admit Card', key: 'upload' },
  { num: 2, label: 'Verify Extracted Subjects', key: 'verify' },
  { num: 3, label: 'Personalized Timetable', key: 'timetable' }
];

export default function TimetableFlowStepper({ currentStep = 1 }) {
  return (
    <nav aria-label="Timetable generation steps" className="no-print mb-8">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((step) => {
          const isDone = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          const bg = isCurrent
            ? 'bg-neo-yellow'
            : isDone
            ? 'bg-neo-green'
            : 'bg-white';

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className={`neo-card-sm flex items-center gap-3 px-4 py-3 ${bg}`}
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-black bg-white font-display text-sm font-bold">
                {isDone ? <CheckCircle2 className="h-4 w-4 text-black" strokeWidth={2.5} /> : step.num}
              </span>
              <span className="font-display text-xs font-bold uppercase tracking-wide sm:text-sm">
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
