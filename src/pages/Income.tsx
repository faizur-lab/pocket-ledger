import { useMemo, useState } from 'react';
import Card from '../components/Card';
import CategoryIcon from '../components/CategoryIcon';
import EmptyState from '../components/EmptyState';
import IncomeForm from '../components/IncomeForm';
import ListState from '../components/ListState';
import MonthPicker from '../components/MonthPicker';
import PageHeader from '../components/PageHeader';
import RowMenu from '../components/RowMenu';
import Sheet from '../components/Sheet';
import { useCategories } from '../hooks/useCategories';
import { useCrud } from '../hooks/useCrud';
import { useLongPress } from '../hooks/useLongPress';
import { useTable } from '../hooks/useTable';
import { formatDate, monthRange, todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { Category, Income as IncomeRow } from '../lib/types';

export default function Income() {
  const [month, setMonth] = useState(() => todayISO().slice(0, 7));
  const list = useTable<IncomeRow>('incomes', { orderBy: 'received_on', ...monthRange(month) });
  const { byId } = useCategories('income');
  const { remove } = useCrud<IncomeRow>('incomes');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<IncomeRow | null>(null);
  const [menuFor, setMenuFor] = useState<IncomeRow | null>(null);

  const total = list.rows.reduce((sum, i) => sum + i.amount, 0);
  const breakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const i of list.rows) totals.set(i.category_id, (totals.get(i.category_id) ?? 0) + i.amount);
    return [...totals].sort((a, b) => b[1] - a[1]);
  }, [list.rows]);

  const onDelete = (income: IncomeRow) => {
    setEditing(null);
    setMenuFor(null);
    void remove(income, `Deleted ${formatBDT(income.amount)}`);
  };

  return (
    <>
      <PageHeader title="Income" addLabel="Add income" onAdd={() => setAdding(true)} />
      <MonthPicker month={month} onChange={setMonth} />
      <div className="mt-4 space-y-4">
        <ListState
          state={list}
          isEmpty={list.rows.length === 0}
          empty={<EmptyState text="No income recorded this month." actionLabel="Add income" onAction={() => setAdding(true)} />}
        >
          <Card>
            <p className="text-sm text-slate-500">Month total</p>
            <p className="text-3xl font-bold text-income">{formatBDT(total)}</p>
            <ul className="mt-4 space-y-3">
              {breakdown.map(([id, amount]) => (
                <li key={id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate">{byId.get(id)?.name ?? 'Category'}</span>
                    <span className="font-semibold">{formatBDT(amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-violet-50">
                    <div className="h-full rounded-full bg-income" style={{ width: `${(amount / total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="py-2!">
            <ul className="divide-y divide-violet-50">
              {list.rows.map((i) => (
                <li key={i.id}>
                  <IncomeItem income={i} category={byId.get(i.category_id)} onEdit={() => setEditing(i)} onMenu={() => setMenuFor(i)} />
                </li>
              ))}
            </ul>
          </Card>
        </ListState>
      </div>

      <Sheet open={adding} title="Add income" onClose={() => setAdding(false)}>
        <IncomeForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={editing !== null} title="Edit income" onClose={() => setEditing(null)}>
        {editing && <IncomeForm income={editing} onDone={() => setEditing(null)} onDelete={() => onDelete(editing)} />}
      </Sheet>
      <RowMenu
        open={menuFor !== null}
        title={menuFor ? formatBDT(menuFor.amount) : ''}
        onClose={() => setMenuFor(null)}
        onEdit={() => {
          setEditing(menuFor);
          setMenuFor(null);
        }}
        onDelete={() => menuFor && onDelete(menuFor)}
      />
    </>
  );
}

interface ItemProps {
  income: IncomeRow;
  category?: Category;
  onEdit: () => void;
  onMenu: () => void;
}

function IncomeItem({ income, category, onEdit, onMenu }: ItemProps) {
  const press = useLongPress(onEdit, onMenu);
  return (
    <button type="button" {...press} className="flex min-h-14 w-full items-center gap-3 text-left select-none [-webkit-touch-callout:none]">
      <CategoryIcon category={category} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{category?.name ?? 'Category'}</span>
        <span className="block truncate text-sm text-slate-500">
          {formatDate(income.received_on, { day: 'numeric', month: 'short' })}
          {income.note && ` · ${income.note}`}
        </span>
      </span>
      <span className="font-bold text-income">{formatBDT(income.amount)}</span>
    </button>
  );
}
