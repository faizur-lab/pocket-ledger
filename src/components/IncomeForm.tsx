import { useState, type FormEvent } from 'react';
import { useCrud } from '../hooks/useCrud';
import { todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { Income } from '../lib/types';
import AmountInput from './AmountInput';
import CategoryChips from './CategoryChips';
import Field from './Field';
import FormActions from './FormActions';

interface Props {
  income?: Income; // set when editing
  onDone: () => void;
  onDelete?: () => void;
}

export default function IncomeForm({ income, onDone, onDelete }: Props) {
  const { add, edit } = useCrud<Income>('incomes');
  const [amount, setAmount] = useState(income ? String(income.amount) : '');
  const [categoryId, setCategoryId] = useState(income?.category_id ?? null);
  const [note, setNote] = useState(income?.note ?? '');
  const [date, setDate] = useState(income?.received_on ?? todayISO());
  const valid = Number(amount) > 0 && categoryId && date;

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const values = { amount: Number(amount), category_id: categoryId, note: note.trim() || null, received_on: date };
    if (income) void edit(income, values);
    else void add(values, `Saved ${formatBDT(values.amount)}`);
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <AmountInput value={amount} onChange={setAmount} autoFocus />
      <Field label="Source">
        <CategoryChips tracker="income" value={categoryId} onChange={setCategoryId} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" required aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </Field>
        <Field label="Note (optional)">
          <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
        </Field>
      </div>
      <FormActions label={income ? 'Save changes' : 'Save'} disabled={!valid} onDelete={onDelete} />
    </form>
  );
}
