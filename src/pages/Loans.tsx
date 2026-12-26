import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import ListState from '../components/ListState';
import LoanCard from '../components/LoanCard';
import LoanForm from '../components/LoanForm';
import PageHeader from '../components/PageHeader';
import Repayments from '../components/Repayments';
import Segmented from '../components/Segmented';
import Sheet from '../components/Sheet';
import { useCrud } from '../hooks/useCrud';
import { netByPerson, outstandingTotal, useLoans } from '../hooks/useLoans';
import { formatBDT } from '../lib/money';
import type { Direction, Loan, LoanBalance } from '../lib/types';

type View = Direction | 'people';

const netLabel = (name: string, net: number) =>
  net > 0 ? `${name} owes you` : net < 0 ? `You owe ${name}` : 'All settled';

export default function Loans() {
  const list = useLoans();
  const { edit, remove } = useCrud<Loan>('loans');
  const [view, setView] = useState<View>('given');
  const [adding, setAdding] = useState(false);
  // Ids, not rows, so an open sheet follows the latest numbers
  const [editingId, setEditingId] = useState<string | null>(null);
  const [repayingId, setRepayingId] = useState<string | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const find = (id: string | null) => list.rows.find((l) => l.id === id);
  const editing = find(editingId);
  const repaying = find(repayingId);
  const deleting = find(deletingId);

  const people = netByPerson(list.rows);
  const person = people.find((p) => p.id === personId);
  const shown = list.rows.filter((l) => l.direction === view);
  const open = shown.filter((l) => l.status === 'open');
  const closed = shown.filter((l) => l.status === 'closed');

  const card = (loan: LoanBalance) => (
    <LoanCard
      key={loan.id}
      loan={loan}
      onEdit={() => setEditingId(loan.id)}
      onRepay={() => setRepayingId(loan.id)}
      onToggleStatus={() =>
        void edit(
          loan,
          { status: loan.status === 'open' ? 'closed' : 'open' },
          loan.status === 'open' ? 'Loan closed' : 'Loan reopened',
        )
      }
    />
  );

  return (
    <>
      <PageHeader title="Loans" addLabel="Add loan" onAdd={() => setAdding(true)} />
      <Segmented<View>
        options={[
          { value: 'given', label: 'Given' },
          { value: 'taken', label: 'Taken' },
          { value: 'people', label: 'By person' },
        ]}
        value={view}
        onChange={setView}
      />
      <div className="mt-4 space-y-4">
        <ListState
          state={list}
          isEmpty={view === 'people' ? people.length === 0 : shown.length === 0}
          empty={
            <EmptyState
              text={view === 'given' ? 'No loans given.' : view === 'taken' ? 'No loans taken.' : 'No loans with anyone yet.'}
              actionLabel="Add loan"
              onAction={() => setAdding(true)}
            />
          }
        >
          {view === 'people' ? (
            <Card className="py-2!">
              <ul className="divide-y divide-violet-50">
                {people.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setPersonId(p.id)} className="flex min-h-14 w-full items-center gap-3 text-left">
                      <span className="min-w-0 flex-1 truncate">
                        {p.net === 0 ? `${p.name}: all settled` : netLabel(p.name, p.net)}
                      </span>
                      {p.net !== 0 && (
                        <span className={`font-bold ${p.net > 0 ? 'text-income' : 'text-expense'}`}>{formatBDT(Math.abs(p.net))}</span>
                      )}
                      <ChevronRight size={18} className="text-slate-400" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <>
              <Card>
                <p className="text-sm text-slate-500">{view === 'given' ? 'Total to receive' : 'Total to pay'}</p>
                <p className={`text-3xl font-bold ${view === 'given' ? 'text-income' : 'text-expense'}`}>
                  {formatBDT(outstandingTotal(list.rows, view))}
                </p>
              </Card>
              {open.map(card)}
              {closed.length > 0 && (
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-slate-600">
                    Closed loans ({closed.length})
                  </summary>
                  <div className="space-y-4">{closed.map(card)}</div>
                </details>
              )}
            </>
          )}
        </ListState>
      </div>

      <Sheet open={person !== undefined} title={person?.name ?? ''} onClose={() => setPersonId(null)}>
        {person && (
          <div className="space-y-4">
            <p className="font-semibold">
              {netLabel(person.name, person.net)}
              {person.net !== 0 && ` ${formatBDT(Math.abs(person.net))}`}
            </p>
            {list.rows.filter((l) => l.person_id === person.id).map(card)}
          </div>
        )}
      </Sheet>
      <Sheet open={adding} title="Add loan" onClose={() => setAdding(false)}>
        <LoanForm initialDirection={view === 'taken' ? 'taken' : 'given'} onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={editing !== undefined} title="Edit loan" onClose={() => setEditingId(null)}>
        {editing && (
          <LoanForm
            loan={editing}
            onDone={() => setEditingId(null)}
            onDelete={() => {
              setEditingId(null);
              setDeletingId(editing.id);
            }}
          />
        )}
      </Sheet>
      <Sheet open={repaying !== undefined} title="Repayment" onClose={() => setRepayingId(null)}>
        {repaying && <Repayments loan={repaying} onDone={() => setRepayingId(null)} />}
      </Sheet>
      {/* Deleting a loan also deletes its repayments, which can't be undone, so ask first */}
      <Sheet open={deleting !== undefined} title="Delete this loan?" onClose={() => setDeletingId(null)}>
        {deleting && (
          <div className="space-y-4">
            <p className="text-slate-600">
              {deleting.label}, {formatBDT(deleting.principal)}. Its repayments are deleted too. This can't be undone.
            </p>
            <button
              type="button"
              onClick={() => {
                setDeletingId(null);
                void remove(deleting, 'Loan deleted', false);
              }}
              className="min-h-12 w-full rounded-2xl bg-expense font-semibold text-white"
            >
              Delete loan
            </button>
            <button type="button" onClick={() => setDeletingId(null)} className="min-h-11 w-full rounded-2xl bg-violet-100 font-semibold text-primary">
              Keep loan
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
