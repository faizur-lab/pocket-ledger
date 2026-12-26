import { useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import Field from '../components/Field';
import FormActions from '../components/FormActions';
import ListState from '../components/ListState';
import PageHeader from '../components/PageHeader';
import Sheet from '../components/Sheet';
import { useToast } from '../components/Toast';
import { useCrud } from '../hooks/useCrud';
import { useLoans } from '../hooks/useLoans';
import { usePeople } from '../hooks/usePeople';
import type { Person } from '../lib/types';

export default function People() {
  const list = usePeople();
  const loans = useLoans();
  const toast = useToast();
  const { remove } = useCrud<Person>('people');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);

  const onDelete = (person: Person) => {
    const theirs = loans.rows.filter((l) => l.person_id === person.id);
    if (theirs.some((l) => l.status === 'open')) return toast.error(`${person.name} still has open loans.`);
    // The database keeps a person as long as any loan points to them
    if (theirs.length > 0) return toast.error(`${person.name} has closed loans. Delete those first.`);
    setEditing(null);
    void remove(person, `Deleted ${person.name}`);
  };

  return (
    <>
      <PageHeader title="People" backTo="/settings" addLabel="Add" onAdd={() => setAdding(true)} />
      <ListState
        state={list}
        isEmpty={list.rows.length === 0}
        empty={<EmptyState text="Nobody here yet. Add friends or family you lend to or borrow from." actionLabel="Add person" onAction={() => setAdding(true)} />}
      >
        <Card className="py-2!">
          <ul className="divide-y divide-violet-50">
            {list.rows.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setEditing(p)} className="flex min-h-14 w-full items-center gap-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    {(p.phone || p.note) && (
                      <span className="block truncate text-sm text-slate-500">{[p.phone, p.note].filter(Boolean).join(' · ')}</span>
                    )}
                  </span>
                  <Pencil size={18} className="text-slate-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </ListState>
      <Sheet open={adding} title="Add person" onClose={() => setAdding(false)}>
        <PersonForm onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={editing !== null} title="Edit person" onClose={() => setEditing(null)}>
        {editing && <PersonForm person={editing} onDone={() => setEditing(null)} onDelete={() => onDelete(editing)} />}
      </Sheet>
    </>
  );
}

function PersonForm({ person, onDone, onDelete }: { person?: Person; onDone: () => void; onDelete?: () => void }) {
  const { add, edit } = useCrud<Person>('people');
  const [name, setName] = useState(person?.name ?? '');
  const [phone, setPhone] = useState(person?.phone ?? '');
  const [note, setNote] = useState(person?.note ?? '');

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const values = { name: name.trim(), phone: phone.trim() || null, note: note.trim() || null };
    if (person) void edit(person, values);
    else void add(values, `Added ${values.name}`);
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Name">
        <input required aria-label="Name" maxLength={60} data-autofocus={person ? undefined : true} value={name} onChange={(e) => setName(e.target.value)} className="field" />
      </Field>
      <Field label="Phone (optional)">
        <input type="tel" aria-label="Phone" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className="field" />
      </Field>
      <Field label="Note (optional)">
        <input aria-label="Note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field" />
      </Field>
      <FormActions label={person ? 'Save changes' : 'Save'} disabled={!name.trim()} onDelete={onDelete} />
    </form>
  );
}
