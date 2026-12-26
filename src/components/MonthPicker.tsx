import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, formatDate } from '../lib/date';

// month is YYYY-MM
export default function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const button = 'flex h-11 w-11 items-center justify-center rounded-full text-primary';
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white shadow-md shadow-violet-100">
      <button type="button" aria-label="Previous month" className={button} onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeft size={22} aria-hidden="true" />
      </button>
      <span className="font-semibold">{formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}</span>
      <button type="button" aria-label="Next month" className={button} onClick={() => onChange(addMonths(month, 1))}>
        <ChevronRight size={22} aria-hidden="true" />
      </button>
    </div>
  );
}
