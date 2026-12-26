import { useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { GripVertical } from 'lucide-react';
import Card from '../components/Card';
import CategoryIcon, { ICONS } from '../components/CategoryIcon';
import EmptyState from '../components/EmptyState';
import Field from '../components/Field';
import FormActions from '../components/FormActions';
import ListState from '../components/ListState';
import PageHeader from '../components/PageHeader';
import Segmented from '../components/Segmented';
import Sheet from '../components/Sheet';
import { useToast } from '../components/Toast';
import { nextSortOrder, useCategories } from '../hooks/useCategories';
import { useCrud } from '../hooks/useCrud';
import { DbError, deleteRow, updateRow } from '../hooks/useTable';
import { CATEGORY_COLORS } from '../lib/constants';
import type { Category, Tracker } from '../lib/types';

const TABS: { value: Tracker; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'investment', label: 'Invest' },
  { value: 'loan', label: 'Loan' },
];

export default function ManageCategories() {
  const [tracker, setTracker] = useState<Tracker>('expense');
  const categories = useCategories(tracker);
  const toast = useToast();
  const { edit } = useCrud<Category>('categories');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const archived = categories.all.filter((c) => c.archived);

  const setArchived = (category: Category, value: boolean) => {
    setEditing(null);
    void edit(category, { archived: value }, value ? `Archived ${category.name}` : `Restored ${category.name}`);
  };

  const onDelete = async (category: Category) => {
    setEditing(null);
    try {
      await deleteRow('categories', category);
      toast.success(`Deleted ${category.name}`);
    } catch (e) {
      if (e instanceof DbError && e.inUse) {
        await edit(category, { archived: true }, `${category.name} has entries, so it was archived instead`);
      } else {
        toast.error(`Not deleted: ${(e as Error).message}`);
      }
    }
  };

  return (
    <>
      <PageHeader title="Categories" backTo="/settings" addLabel="Add" onAdd={() => setAdding(true)} />
      <Segmented options={TABS} value={tracker} onChange={setTracker} />
      <div className="mt-4 space-y-4">
        <ListState
          state={categories}
          isEmpty={categories.all.length === 0}
          empty={<EmptyState text="No categories yet." actionLabel="Add category" onAction={() => setAdding(true)} />}
        >
          <p className="text-sm text-slate-500">Tap to edit. Drag the handle to reorder.</p>
          <SortableList key={tracker} categories={categories.active} onEdit={setEditing} />
          {archived.length > 0 && (
            <Card className="py-3!">
              <h2 className="font-semibold">Archived</h2>
              <ul className="divide-y divide-violet-50">
                {archived.map((c) => (
                  <li key={c.id} className="flex min-h-14 items-center gap-3">
                    <CategoryIcon category={c} size={36} />
                    <span className="min-w-0 flex-1 truncate text-slate-500">{c.name}</span>
                    <button type="button" onClick={() => setArchived(c, false)} className="min-h-11 px-2 text-sm font-semibold text-primary">
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </ListState>
      </div>

      <Sheet open={adding} title="Add category" onClose={() => setAdding(false)}>
        <CategoryForm tracker={tracker} onDone={() => setAdding(false)} />
      </Sheet>
      <Sheet open={editing !== null} title="Edit category" onClose={() => setEditing(null)}>
        {editing && (
          <CategoryForm
            tracker={tracker}
            category={editing}
            onDone={() => setEditing(null)}
            onArchive={() => setArchived(editing, true)}
            onDelete={() => void onDelete(editing)}
          />
        )}
      </Sheet>
    </>
  );
}

function SortableList({ categories, onEdit }: { categories: Category[]; onEdit: (category: Category) => void }) {
  const toast = useToast();
  const list = useRef<HTMLUListElement>(null);
  // Set while dragging and saving. Otherwise the order comes from the database.
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const byId = new Map(categories.map((c) => [c.id, c]));
  const shown = order ? order.flatMap((id) => byId.get(id) ?? []) : categories;
  const position = new Map(shown.map((c, i) => [c.id, i]));

  const move = (id: string, to: number) => {
    const ids = shown.map((c) => c.id).filter((x) => x !== id);
    ids.splice(Math.max(0, Math.min(to, ids.length)), 0, id);
    setOrder(ids);
    return ids;
  };

  const save = async (ids: string[]) => {
    const changed = ids.flatMap((id, i) => {
      const category = byId.get(id);
      return category && category.sort_order !== i + 1 ? [{ category, sort_order: i + 1 }] : [];
    });
    try {
      await Promise.all(changed.map(({ category, sort_order }) => updateRow('categories', category, { sort_order })));
    } catch (e) {
      toast.error(`Order not saved: ${(e as Error).message}`);
    }
    setOrder(null);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging || !list.current) return;
    const { top, height } = list.current.getBoundingClientRect();
    const index = Math.floor(((e.clientY - top) / height) * shown.length);
    if (shown[index] && shown[index].id !== dragging) move(dragging, index);
  };

  const onPointerEnd = () => {
    setDragging(null);
    if (dragging && order) void save(order);
  };

  return (
    <Card className="py-2!">
      {/* Rows keep their place in the page and only change visual order, because moving
          the dragged element itself would make the browser drop it */}
      <ul ref={list} className="flex flex-col">
        {categories.map((c) => (
          <li key={c.id} style={{ order: position.get(c.id) }} className={`flex items-center rounded-xl ${dragging === c.id ? 'bg-violet-100' : ''}`}>
            <button type="button" onClick={() => onEdit(c)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left">
              <CategoryIcon category={c} size={36} />
              <span className="truncate font-medium">{c.name}</span>
            </button>
            <button
              type="button"
              aria-label={`Move ${c.name}. Use the up and down arrow keys.`}
              className="-mr-2 flex h-11 w-11 touch-none items-center justify-center text-slate-400"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(c.id);
              }}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onKeyDown={(e) => {
                const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                if (!step) return;
                e.preventDefault();
                void save(move(c.id, position.get(c.id)! + step));
              }}
            >
              <GripVertical size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

interface FormProps {
  tracker: Tracker;
  category?: Category; // set when editing
  onDone: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
}

function CategoryForm({ tracker, category, onDone, onArchive, onDelete }: FormProps) {
  const { all } = useCategories(tracker);
  const { add, edit } = useCrud<Category>('categories');
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'circle');
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0]);
  const same = all.find((c) => c.id !== category?.id && c.name.toLowerCase() === name.trim().toLowerCase());
  const valid = name.trim() && !same;
  // Default categories have colours outside the 8 swatches, so keep showing the current one
  const swatches = category && !CATEGORY_COLORS.includes(category.color) ? [category.color, ...CATEGORY_COLORS] : CATEGORY_COLORS;

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const values = { name: name.trim(), icon, color };
    if (category) void edit(category, values);
    else void add({ ...values, tracker, sort_order: nextSortOrder(all), archived: false }, `Added ${values.name}`);
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center gap-3">
        <CategoryIcon category={{ icon, color }} size={48} />
        <input required aria-label="Name" maxLength={40} placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} className="field" />
      </div>
      {same && (
        <p role="alert" className="text-sm text-expense">
          {same.archived ? `"${same.name}" is archived. Restore it from the list instead.` : `"${same.name}" already exists.`}
        </p>
      )}
      <Field label="Colour">
        <div className="flex flex-wrap gap-1">
          {swatches.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              aria-pressed={c === color}
              onClick={() => setColor(c)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${c === color ? 'border-primary' : 'border-transparent'}`}
            >
              <span className="h-7 w-7 rounded-full" style={{ backgroundColor: c }} />
            </button>
          ))}
        </div>
      </Field>
      <Field label="Icon">
        <div className="grid max-h-56 grid-cols-6 gap-1 overflow-y-auto">
          {Object.entries(ICONS).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              aria-label={`Icon ${key}`}
              aria-pressed={key === icon}
              onClick={() => setIcon(key)}
              className={`flex h-11 items-center justify-center rounded-xl ${key === icon ? 'bg-violet-100 text-primary' : 'text-slate-600'}`}
            >
              <Icon size={22} aria-hidden="true" />
            </button>
          ))}
        </div>
      </Field>
      <FormActions label={category ? 'Save changes' : 'Save'} disabled={!valid} onDelete={onDelete}>
        {onArchive && (
          <button type="button" onClick={onArchive} className="min-h-11 w-full rounded-2xl bg-violet-100 font-semibold text-primary">
            Archive
          </button>
        )}
      </FormActions>
    </form>
  );
}
