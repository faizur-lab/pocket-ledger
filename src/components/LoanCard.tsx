import { useCategories } from '../hooks/useCategories';
import { formatDate, todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { LoanBalance } from '../lib/types';
import Card from './Card';

interface Props {
  loan: LoanBalance;
  onEdit: () => void;
  onRepay: () => void;
  onToggleStatus: () => void;
}

export default function LoanCard({ loan, onEdit, onRepay, onToggleStatus }: Props) {
  const { byId } = useCategories('loan');
  const purpose = loan.category_id ? byId.get(loan.category_id) : undefined;
  const isOpen = loan.status === 'open';
  const isOverdue = isOpen && loan.due_on !== null && loan.due_on < todayISO();
  const progress = Math.min(100, (loan.repaid / loan.principal) * 100);
  const badge = 'rounded-full px-2.5 py-1 text-xs font-semibold';
  const button = 'min-h-11 flex-1 rounded-2xl bg-violet-50 px-1 text-sm font-semibold text-primary';

  return (
    <Card>
      <h3 className="font-semibold break-words">{loan.label}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {purpose && <span className={`${badge} bg-violet-100 text-violet-800`}>{purpose.name}</span>}
        {isOverdue && <span className={`${badge} bg-red-100 text-red-700`}>Overdue</span>}
        {!isOpen && <span className={`${badge} bg-slate-100 text-slate-600`}>Closed</span>}
      </div>
      <p className="mt-3 text-2xl font-bold">{formatBDT(Math.max(0, loan.outstanding))}</p>
      <p className="text-sm text-slate-500">outstanding of {formatBDT(loan.principal)}</p>
      <div
        role="progressbar"
        aria-label="Repaid"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-sm text-slate-500">
        <span>Repaid {formatBDT(loan.repaid)}</span>
        <span className={isOverdue ? 'font-semibold text-expense' : ''}>
          {loan.due_on ? `Due ${formatDate(loan.due_on)}` : `Since ${formatDate(loan.issued_on)}`}
        </span>
      </div>
      {loan.note && <p className="mt-2 text-sm text-slate-500">{loan.note}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onRepay} className={button}>Repayment</button>
        <button type="button" onClick={onToggleStatus} className={button}>{isOpen ? 'Mark closed' : 'Reopen'}</button>
        <button type="button" onClick={onEdit} className={button}>Edit</button>
      </div>
    </Card>
  );
}
