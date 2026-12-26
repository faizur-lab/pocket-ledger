import { useState, type FormEvent } from 'react';
import { useCrud } from '../hooks/useCrud';
import { statusAfter } from '../hooks/useLoans';
import { todayISO } from '../lib/date';
import type { Direction, Loan, LoanBalance } from '../lib/types';
import AmountInput from './AmountInput';
import CategoryChips from './CategoryChips';
import Field from './Field';
import FormActions from './FormActions';
import PersonPicker from './PersonPicker';
import Segmented from './Segmented';

interface Props {
  loan?: LoanBalance; // set when editing
  initialDirection?: Direction;
  onDone: () => void;
  onDelete?: () => void;
}

export default function LoanForm({ loan, initialDirection = 'given', onDone, onDelete }: Props) {
  const { add, edit } = useCrud<Loan>('loans');
  const [direction, setDirection] = useState<Direction>(loan?.direction ?? initialDirection);
  const [personId, setPersonId] = useState(loan?.person_id ?? null);
  const [amount, setAmount] = useState(loan ? String(loan.principal) : '');
  const [categoryId, setCategoryId] = useState(loan?.category_id ?? null);
  const [issued, setIssued] = useState(loan?.issued_on ?? todayISO());
  const [due, setDue] = useState(loan?.due_on ?? '');
  const [note, setNote] = useState(loan?.note ?? '');
  const valid = Number(amount) > 0 && personId && issued && (!due || due >= issued);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const principal = Number(amount);
    const values = {
      direction,
      person_id: personId,
      category_id: categoryId,
      principal,
      issued_on: issued,
      due_on: due || null,
      note: note.trim() || null,
    };
    if (loan) void edit(loan, { ...values, status: statusAfter(loan, principal - loan.repaid) });
    else void add({ ...values, status: 'open' }, 'Loan saved');
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <Segmented
        options={[
          { value: 'given', label: 'I gave a loan' },
          { value: 'taken', label: 'I took a loan' },
        ]}
        value={direction}
        onChange={setDirection}
      />
      <Field label={direction === 'given' ? 'Given to' : 'Taken from'}>
        <PersonPicker value={personId} onChange={setPersonId} />
      </Field>
      <AmountInput value={amount} onChange={setAmount} />
      <Field label="Purpose (optional)">
        <CategoryChips tracker="loan" value={categoryId} onChange={(id) => setCategoryId(id === categoryId ? null : id)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <input type="date" required aria-label="Date" value={issued} onChange={(e) => setIssued(e.target.value)} className="field" />
        </Field>
        <Field label="Due (optional)">
          <input type="date" min={issued} aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} className="field" />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
      </Field>
      <FormActions label={loan ? 'Save changes' : 'Save'} disabled={!valid} onDelete={onDelete} />
    </form>
  );
}
