import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useCrud } from '../hooks/useCrud';
import { statusAfter } from '../hooks/useLoans';
import { updateRow, useTable } from '../hooks/useTable';
import { formatDate, todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { Loan, LoanBalance, LoanPayment } from '../lib/types';
import AmountInput from './AmountInput';
import Field from './Field';
import FormActions from './FormActions';
import { useToast } from './Toast';

export default function Repayments({ loan, onDone }: { loan: LoanBalance; onDone: () => void }) {
  const toast = useToast();
  const { add, remove } = useCrud<LoanPayment>('loan_payments');
  const payments = useTable<LoanPayment>('loan_payments', { orderBy: 'paid_on' });
  const history = payments.rows.filter((p) => p.loan_id === loan.id);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const valid = Number(amount) > 0 && date;

  const syncStatus = async (outstanding: number) => {
    const status = statusAfter(loan, outstanding);
    if (status === loan.status) return;
    try {
      await updateRow<Loan>('loans', loan, { status });
      toast.success(status === 'closed' ? 'Fully repaid. Loan closed.' : 'Loan reopened');
    } catch (e) {
      toast.error(`Loan status not updated: ${(e as Error).message}`);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onDone();
    const values = { loan_id: loan.id, amount: Number(amount), paid_on: date, note: note.trim() || null };
    if (await add(values, `Repayment of ${formatBDT(values.amount)} saved`)) {
      await syncStatus(loan.outstanding - values.amount);
    }
  };

  const removePayment = async (payment: LoanPayment) => {
    // No undo: it would restore the repayment without its effect on the loan's status
    if (await remove(payment, `Deleted repayment of ${formatBDT(payment.amount)}`, false)) {
      await syncStatus(loan.outstanding + payment.amount);
    }
  };

  return (
    <>
      <form onSubmit={(e) => void save(e)} className="space-y-4">
        <p className="text-sm text-slate-500">
          {loan.label}. {formatBDT(Math.max(0, loan.outstanding))} outstanding.
        </p>
        <AmountInput value={amount} onChange={setAmount} autoFocus />
        {loan.outstanding > 0 && (
          <button type="button" onClick={() => setAmount(String(loan.outstanding))} className="min-h-11 text-sm font-semibold text-primary underline">
            Use full amount
          </button>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input type="date" required aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
          </Field>
          <Field label="Note (optional)">
            <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
          </Field>
        </div>
        <FormActions label="Add repayment" disabled={!valid} />
      </form>
      {history.length > 0 && (
        <section className="mt-5">
          <h3 className="font-semibold">Past repayments</h3>
          <ul className="divide-y divide-violet-50">
            {history.map((p) => (
              <li key={p.id} className="flex min-h-12 items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 truncate text-slate-500">
                  {formatDate(p.paid_on)}
                  {p.note && ` · ${p.note}`}
                </span>
                <span className="font-semibold">{formatBDT(p.amount)}</span>
                <button
                  type="button"
                  aria-label={`Delete repayment of ${formatBDT(p.amount)}`}
                  onClick={() => void removePayment(p)}
                  className="-mr-2 flex h-11 w-11 items-center justify-center text-expense"
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
