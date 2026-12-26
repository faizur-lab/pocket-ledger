import { useMemo, useState, type FormEvent } from 'react';
import { useCrud } from '../hooks/useCrud';
import { useTable } from '../hooks/useTable';
import { PAYMENT_METHODS } from '../lib/constants';
import { addDays, getTimeZone, todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { Expense } from '../lib/types';
import AmountInput from './AmountInput';
import CategoryChips from './CategoryChips';
import Chip from './Chip';
import Field from './Field';
import FormActions from './FormActions';

interface Props {
  expense?: Expense; // set when editing
  onDone: () => void;
  onDelete?: () => void;
}

export default function ExpenseForm({ expense, onDone, onDelete }: Props) {
  const { add, edit } = useCrud<Expense>('expenses');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [categoryId, setCategoryId] = useState(expense?.category_id ?? null);
  const [payment, setPayment] = useState(expense?.payment_method ?? PAYMENT_METHODS[0]);
  const [note, setNote] = useState(expense?.note ?? '');
  const [date, setDate] = useState(expense?.spent_on ?? todayISO());

  const [today] = useState(() => todayISO());
  const recent = useTable<Expense>('expenses', { orderBy: 'spent_on', from: addDays(today, -30), to: today });
  const usage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of recent.rows) counts.set(e.category_id, (counts.get(e.category_id) ?? 0) + 1);
    return counts;
  }, [recent.rows]);

  const valid = Number(amount) > 0 && categoryId && date;

  const save = (another: boolean) => {
    if (!valid) return;
    const values = {
      amount: Number(amount),
      category_id: categoryId,
      payment_method: payment,
      note: note.trim() || null,
      spent_on: date,
    };
    // Not awaited: the list updates at once and a toast reports the result
    if (expense) void edit(expense, values);
    else void add({ ...values, tz: getTimeZone() }, `Saved ${formatBDT(values.amount)}`);

    if (!another) return onDone();
    setAmount('');
    setCategoryId(null);
    setNote('');
    document.querySelector<HTMLElement>('dialog[open] [data-autofocus]')?.focus();
  };

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save(false);
      }}
      className="space-y-4"
    >
      <AmountInput value={amount} onChange={setAmount} autoFocus />
      <Field label="Category">
        <CategoryChips tracker="expense" value={categoryId} onChange={setCategoryId} usage={usage} />
      </Field>
      <Field label="Paid with">
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map((method) => (
            <Chip key={method} selected={method === payment} onClick={() => setPayment(method)}>
              {method}
            </Chip>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" required aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </Field>
        <Field label="Note (optional)">
          <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
        </Field>
      </div>
      <FormActions label={expense ? 'Save changes' : 'Save'} disabled={!valid} onDelete={onDelete}>
        {!expense && (
          <button type="button" disabled={!valid} onClick={() => save(true)} className="min-h-11 w-full rounded-2xl bg-violet-100 font-semibold text-primary disabled:opacity-50">
            Save & add another
          </button>
        )}
      </FormActions>
    </form>
  );
}
