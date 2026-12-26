import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../components/Card';
import CategoryIcon from '../components/CategoryIcon';
import EmptyState from '../components/EmptyState';
import ExpenseForm from '../components/ExpenseForm';
import ListState from '../components/ListState';
import MonthPicker from '../components/MonthPicker';
import RowMenu from '../components/RowMenu';
import Sheet from '../components/Sheet';
import { useCategories } from '../hooks/useCategories';
import { useCrud } from '../hooks/useCrud';
import { useLongPress } from '../hooks/useLongPress';
import { useTable } from '../hooks/useTable';
import { addDays, formatDate, monthRange, todayISO } from '../lib/date';
import { formatBDT } from '../lib/money';
import type { Expense } from '../lib/types';

const total = (rows: Expense[]) => rows.reduce((sum, e) => sum + e.amount, 0);

export default function Expenses() {
  const today = todayISO();
  const [day, setDay] = useState(today);
  const month = day.slice(0, 7);
  const list = useTable<Expense>('expenses', { orderBy: 'spent_on', ...monthRange(month) });
  const { rows } = list;
  const { byId } = useCategories('expense');
  const { remove } = useCrud<Expense>('expenses');
  const [, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Expense | null>(null);
  const [menuFor, setMenuFor] = useState<Expense | null>(null);

  const dayRows = rows.filter((e) => e.spent_on === day);
  const groups = useMemo(() => {
    const byCategory = new Map<string, Expense[]>();
    for (const e of rows) {
      if (e.spent_on === day) byCategory.set(e.category_id, [...(byCategory.get(e.category_id) ?? []), e]);
    }
    return [...byCategory].sort((a, b) => total(b[1]) - total(a[1]));
  }, [rows, day]);

  const changeMonth = (next: string) => setDay(next === today.slice(0, 7) ? today : monthRange(next).to);

  const onDelete = (expense: Expense) => {
    setMenuFor(null);
    setEditing(null);
    void remove(expense, `Deleted ${formatBDT(expense.amount)}`);
  };

  return (
    <>
      <header className="mb-4 flex items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Expenses</h1>
        <p className="text-right text-sm text-slate-500">
          Month total <span className="block text-lg font-bold text-expense">{formatBDT(total(rows))}</span>
        </p>
      </header>
      <MonthPicker month={month} onChange={changeMonth} />
      <DateStrip day={day} today={today} hasEntries={new Set(rows.map((e) => e.spent_on))} onChange={setDay} />

      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold">
          {day === today ? 'Today' : formatDate(day, { weekday: 'short', day: 'numeric', month: 'short' })}
        </h2>
        <span className="text-xl font-bold text-expense">{formatBDT(total(dayRows))}</span>
      </div>

      <ListState
        state={list}
        isEmpty={groups.length === 0}
        empty={
          <EmptyState
            text={day === today ? 'Nothing logged today yet.' : 'Nothing logged on this day.'}
            actionLabel="Add expense"
            onAction={() => setParams({ add: '1' })}
          />
        }
      >
        <div className="space-y-3">
          {groups.map(([categoryId, items]) => (
            <Card key={categoryId} className="py-3!">
              <div className="flex items-center gap-3 pb-1">
                <CategoryIcon category={byId.get(categoryId)} size={36} />
                <h3 className="min-w-0 flex-1 truncate font-semibold">{byId.get(categoryId)?.name ?? 'Category'}</h3>
                {items.length > 1 && <span className="text-sm text-slate-500">{formatBDT(total(items))}</span>}
              </div>
              <ul>
                {items.map((e) => (
                  <li key={e.id}>
                    <ExpenseRow expense={e} onEdit={() => setEditing(e)} onMenu={() => setMenuFor(e)} />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </ListState>

      <Sheet open={editing !== null} title="Edit expense" onClose={() => setEditing(null)}>
        {editing && (
          <ExpenseForm expense={editing} onDone={() => setEditing(null)} onDelete={() => onDelete(editing)} />
        )}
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

function ExpenseRow({ expense, onEdit, onMenu }: { expense: Expense; onEdit: () => void; onMenu: () => void }) {
  const press = useLongPress(onEdit, onMenu);
  return (
    <button
      type="button"
      {...press}
      className="flex min-h-11 w-full items-center justify-between gap-3 pl-12 text-left select-none [-webkit-touch-callout:none]"
    >
      <span className="min-w-0 truncate text-sm text-slate-500">
        {expense.payment_method}
        {expense.note && ` · ${expense.note}`}
      </span>
      <span className="font-bold text-expense">{formatBDT(expense.amount)}</span>
    </button>
  );
}

interface StripProps {
  day: string;
  today: string;
  hasEntries: Set<string>;
  onChange: (day: string) => void;
}

function DateStrip({ day, today, hasEntries, onChange }: StripProps) {
  const selected = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The braces matter: newer browsers return a promise here, which React would treat as a cleanup
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [day]);

  // The current month stops at today, unless something is logged later than that
  const { from, to } = monthRange(day.slice(0, 7));
  const last = [day, ...hasEntries, today < to ? today : to].sort().at(-1)!;
  const days: string[] = [];
  for (let d = from; d <= (last < to ? last : to); d = addDays(d, 1)) days.push(d);

  return (
    <div className="-mx-4 my-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {days.map((d) => (
        <button
          key={d}
          ref={d === day ? selected : undefined}
          type="button"
          aria-pressed={d === day}
          aria-label={formatDate(d)}
          onClick={() => onChange(d)}
          className={`flex h-16 w-12 shrink-0 flex-col items-center justify-center rounded-2xl ${
            d === day ? 'bg-primary text-white' : 'bg-white text-slate-700'
          } ${d === today && d !== day ? 'ring-2 ring-primary' : ''}`}
        >
          <span className="text-xs opacity-80">{formatDate(d, { weekday: 'short' })}</span>
          <span className="font-bold">{Number(d.slice(8))}</span>
          <span className={`mt-0.5 h-1 w-1 rounded-full ${hasEntries.has(d) ? 'bg-current' : ''}`} />
        </button>
      ))}
    </div>
  );
}
