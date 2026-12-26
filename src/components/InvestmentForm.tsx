import { useState, type FormEvent } from 'react';
import { useCrud } from '../hooks/useCrud';
import { todayISO } from '../lib/date';
import type { Investment } from '../lib/types';
import AmountInput from './AmountInput';
import CategoryChips from './CategoryChips';
import Field from './Field';
import FormActions from './FormActions';

interface Props {
  investment?: Investment; // set when editing
  onDone: () => void;
  onDelete?: () => void;
}

export default function InvestmentForm({ investment, onDone, onDelete }: Props) {
  const { add, edit } = useCrud<Investment>('investments');
  const [amount, setAmount] = useState(investment ? String(investment.amount_invested) : '');
  const [categoryId, setCategoryId] = useState(investment?.category_id ?? null);
  const [name, setName] = useState(investment?.name ?? '');
  const [institution, setInstitution] = useState(investment?.institution ?? '');
  const [rate, setRate] = useState(investment?.expected_rate?.toString() ?? '');
  const [start, setStart] = useState(investment?.invested_on ?? todayISO());
  const [maturity, setMaturity] = useState(investment?.maturity_on ?? '');
  const [note, setNote] = useState(investment?.note ?? '');
  const valid = amount !== '' && Number(amount) >= 0 && categoryId && name.trim() && start && (!maturity || maturity >= start);

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const values = {
      name: name.trim(),
      category_id: categoryId,
      institution: institution.trim() || null,
      expected_rate: rate === '' ? null : Number(rate),
      amount_invested: Number(amount),
      invested_on: start,
      maturity_on: maturity || null,
      note: note.trim() || null,
    };
    if (investment) void edit(investment, values);
    else void add({ ...values, current_value: null }, `Saved ${values.name}`);
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <AmountInput value={amount} onChange={setAmount} label="Amount invested" autoFocus />
      <Field label="Type">
        <CategoryChips tracker="investment" value={categoryId} onChange={setCategoryId} />
      </Field>
      <Field label="Name">
        <input required aria-label="Name" maxLength={100} placeholder="e.g. 5-yr Paribar Sanchayapatra" value={name} onChange={(e) => setName(e.target.value)} className="field" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bank or broker">
          <input aria-label="Bank or broker" maxLength={100} value={institution} onChange={(e) => setInstitution(e.target.value)} className="field" />
        </Field>
        <Field label="Rate (% a year)">
          <input type="number" inputMode="decimal" min="0" max="999" step="0.01" aria-label="Rate" value={rate} onChange={(e) => setRate(e.target.value)} className="field" />
        </Field>
        <Field label="Start date">
          <input type="date" required aria-label="Start date" value={start} onChange={(e) => setStart(e.target.value)} className="field" />
        </Field>
        <Field label="Maturity (optional)">
          <input type="date" min={start} aria-label="Maturity date" value={maturity} onChange={(e) => setMaturity(e.target.value)} className="field" />
        </Field>
      </div>
      <Field label="Note (optional)">
        <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
      </Field>
      <FormActions label={investment ? 'Save changes' : 'Save'} disabled={!valid} onDelete={onDelete} />
    </form>
  );
}
