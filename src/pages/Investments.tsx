import { useState, type FormEvent } from 'react';
import AmountInput from '../components/AmountInput';
import Card from '../components/Card';
import CategoryIcon from '../components/CategoryIcon';
import Donut from '../components/Donut';
import EmptyState from '../components/EmptyState';
import FormActions from '../components/FormActions';
import InvestmentForm from '../components/InvestmentForm';
import ListState from '../components/ListState';
import PageHeader from '../components/PageHeader';
import Sheet from '../components/Sheet';
import { useCategories } from '../hooks/useCategories';
import { useCrud } from '../hooks/useCrud';
import { useTable } from '../hooks/useTable';
import { formatDate, timeUntil, todayISO } from '../lib/date';
import { currentValue, formatBDT, formatGain } from '../lib/money';
import type { Category, Investment } from '../lib/types';

export default function Investments() {
  const list = useTable<Investment>('investments', { orderBy: 'invested_on' });
  const { byId } = useCategories('investment');
  const { remove } = useCrud<Investment>('investments');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [valuing, setValuing] = useState<Investment | null>(null);

  const invested = list.rows.reduce((sum, i) => sum + i.amount_invested, 0);
  const current = list.rows.reduce((sum, i) => sum + currentValue(i), 0);
  const allocation = new Map<string, number>();
  for (const i of list.rows) allocation.set(i.category_id, (allocation.get(i.category_id) ?? 0) + currentValue(i));

  return (
    <>
      <PageHeader title="Investments" addLabel="Add" onAdd={() => setAdding(true)} />
      <div className="space-y-4">
        <ListState
          state={list}
          isEmpty={list.rows.length === 0}
          empty={<EmptyState text="No investments yet." actionLabel="Add investment" onAction={() => setAdding(true)} />}
        >
          <Card>
            <p className="text-sm text-slate-500">Current value</p>
            <p className="text-3xl font-bold">{formatBDT(current)}</p>
            <div className="mt-2 flex justify-between gap-3 text-sm">
              <span className="text-slate-500">Invested {formatBDT(invested)}</span>
              <Gain invested={invested} current={current} />
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Allocation</h2>
            <Donut title="Allocation by type" totals={allocation} categories={byId} />
          </Card>
          {list.rows.map((i) => (
            <InvestmentCard key={i.id} investment={i} category={byId.get(i.category_id)} onEdit={() => setEditing(i)} onUpdateValue={() => setValuing(i)} />
          ))}
        </ListState>
      </div>

      <Sheet open={adding} title="Add investment" onClose={() => setAdding(false)}>
        <InvestmentForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={editing !== null} title="Edit investment" onClose={() => setEditing(null)}>
        {editing && (
          <InvestmentForm
            investment={editing}
            onDone={() => setEditing(null)}
            onDelete={() => {
              setEditing(null);
              void remove(editing, `Deleted ${editing.name}`);
            }}
          />
        )}
      </Sheet>
      <Sheet open={valuing !== null} title="Update value" onClose={() => setValuing(null)}>
        {valuing && <ValueForm investment={valuing} onDone={() => setValuing(null)} />}
      </Sheet>
    </>
  );
}

function Gain({ invested, current }: { invested: number; current: number }) {
  const gain = current - invested;
  const color = gain > 0 ? 'text-income' : gain < 0 ? 'text-expense' : 'text-slate-500';
  return <span className={`font-semibold ${color}`}>{formatGain(invested, current)}</span>;
}

interface CardProps {
  investment: Investment;
  category?: Category;
  onEdit: () => void;
  onUpdateValue: () => void;
}

function InvestmentCard({ investment: i, category, onEdit, onUpdateValue }: CardProps) {
  const button = 'min-h-11 flex-1 rounded-2xl bg-violet-50 text-sm font-semibold text-primary';
  return (
    <Card>
      <div className="flex items-start gap-3">
        <CategoryIcon category={category} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">{i.name}</h3>
          <p className="text-sm text-slate-500">
            {category?.name}
            {i.institution && ` · ${i.institution}`}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-xl font-bold">{formatBDT(currentValue(i))}</p>
          <p className="text-sm text-slate-500">Invested {formatBDT(i.amount_invested)}</p>
        </div>
        <Gain invested={i.amount_invested} current={currentValue(i)} />
      </div>
      <p className="mt-2 text-sm text-slate-500">
        Since {formatDate(i.invested_on)}
        {i.expected_rate !== null && ` · ${i.expected_rate}% a year`}
      </p>
      {i.maturity_on && (
        <p className="mt-1 text-sm font-medium text-primary">
          {i.maturity_on <= todayISO() ? 'Matured' : `Matures in ${timeUntil(i.maturity_on)}`} ({formatDate(i.maturity_on)})
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onUpdateValue} className={button}>Update value</button>
        <button type="button" onClick={onEdit} className={button}>Edit</button>
      </div>
    </Card>
  );
}

function ValueForm({ investment, onDone }: { investment: Investment; onDone: () => void }) {
  const { edit } = useCrud<Investment>('investments');
  const [value, setValue] = useState(String(currentValue(investment)));
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (value === '') return;
    void edit(investment, { current_value: Number(value) }, 'Value updated');
    onDone();
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <p className="text-sm text-slate-500">What {investment.name} is worth today</p>
      <AmountInput value={value} onChange={setValue} label="Current value" autoFocus />
      <FormActions label="Update value" disabled={value === ''} />
    </form>
  );
}
