import { useState } from 'react';
import { Plus } from 'lucide-react';
import { usePeople } from '../hooks/usePeople';
import { insertRow } from '../hooks/useTable';
import type { Person } from '../lib/types';
import Chip from './Chip';
import { useToast } from './Toast';

interface Props {
  value: string | null;
  onChange: (personId: string | null) => void;
}

// Search people, or type a new name and add it on the spot
export default function PersonPicker({ value, onChange }: Props) {
  const { rows, loading } = usePeople();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const selected = rows.find((p) => p.id === value);
  if (selected) {
    return (
      <div className="flex items-center justify-between rounded-2xl bg-violet-100 px-4">
        <span className="font-semibold text-primary">{selected.name}</span>
        <button type="button" onClick={() => onChange(null)} className="min-h-11 text-sm text-primary underline">
          Change
        </button>
      </div>
    );
  }

  const name = search.trim();
  const matches = rows.filter((p) => p.name.toLowerCase().includes(name.toLowerCase())).slice(0, 8);
  const exact = rows.find((p) => p.name.toLowerCase() === name.toLowerCase());

  const create = async () => {
    if (exact) return onChange(exact.id);
    if (!name || busy) return;
    setBusy(true);
    try {
      const person = await insertRow<Person>('people', { name, phone: null, note: null });
      onChange(person.id);
    } catch (e) {
      toast.error(`Person not saved: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        aria-label="Person"
        autoComplete="off"
        maxLength={60}
        placeholder="Search, or type a new name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault(); // don't submit the form around it
          void create();
        }}
        className="field"
      />
      <div className="flex flex-wrap gap-2">
        {matches.map((p) => (
          <Chip key={p.id} onClick={() => onChange(p.id)}>
            {p.name}
          </Chip>
        ))}
        {name && !exact && !loading && (
          <Chip onClick={() => void create()}>
            <Plus size={16} aria-hidden="true" /> {busy ? 'Adding…' : `Add "${name}"`}
          </Chip>
        )}
      </div>
    </div>
  );
}
