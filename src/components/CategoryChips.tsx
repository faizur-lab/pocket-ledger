import { useState } from 'react';
import { Plus } from 'lucide-react';
import { nextSortOrder, useCategories } from '../hooks/useCategories';
import { insertRow, updateRow } from '../hooks/useTable';
import { CATEGORY_COLORS } from '../lib/constants';
import type { Category, Tracker } from '../lib/types';
import CategoryIcon from './CategoryIcon';
import Chip from './Chip';
import { useToast } from './Toast';

const VISIBLE = 6;

interface Props {
  tracker: Tracker;
  value: string | null;
  onChange: (categoryId: string) => void;
  /** How often each category was used lately. The most used come first. */
  usage?: Map<string, number>;
}

export default function CategoryChips({ tracker, value, onChange, usage }: Props) {
  const { all, active, byId, loading, error, reload } = useCategories(tracker);
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const [newName, setNewName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const count = (c: Category) => usage?.get(c.id) ?? 0;
  const ranked = [...active].sort((a, b) => count(b) - count(a) || a.sort_order - b.sort_order);
  const shown = expanded ? ranked : ranked.slice(0, VISIBLE);
  // Always show the chosen one, even if it is under "More" or archived
  const selected = value ? byId.get(value) : undefined;
  if (selected && !shown.includes(selected)) shown.push(selected);

  const create = async () => {
    const name = newName?.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      let category = all.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (category?.archived) category = await updateRow('categories', category, { archived: false });
      category ??= await insertRow<Category>('categories', {
        tracker,
        name,
        icon: 'circle',
        color: CATEGORY_COLORS[all.length % CATEGORY_COLORS.length],
        sort_order: nextSortOrder(all),
        archived: false,
      });
      onChange(category.id);
      setNewName(null);
    } catch (e) {
      toast.error(`Category not saved: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="py-3 text-sm text-slate-500">Loading categories…</p>;
  if (error) {
    return (
      <button type="button" onClick={() => void reload()} className="min-h-11 text-sm text-expense underline">
        Categories did not load. Tap to retry.
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {shown.map((c) => (
          <Chip key={c.id} selected={c.id === value} onClick={() => onChange(c.id)}>
            <CategoryIcon category={c} size={26} />
            {c.name}
          </Chip>
        ))}
        {ranked.length > VISIBLE && (
          <Chip onClick={() => setExpanded(!expanded)}>{expanded ? 'Less' : 'More'}</Chip>
        )}
        <Chip onClick={() => setNewName(newName === null ? '' : null)}>
          <Plus size={16} aria-hidden="true" /> New
        </Chip>
      </div>
      {newName !== null && (
        <div className="flex gap-2">
          <input
            autoFocus
            maxLength={40}
            aria-label="New category name"
            placeholder="Category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault(); // don't submit the form around it
              void create();
            }}
            className="field"
          />
          <button
            type="button"
            onClick={() => void create()}
            disabled={busy || !newName.trim()}
            className="min-h-11 rounded-2xl bg-primary px-5 font-semibold text-white disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
