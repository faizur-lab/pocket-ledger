import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Category, Tracker } from '../lib/types';
import { useTable } from './useTable';

interface CategoriesState {
  rows: Category[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const CategoriesContext = createContext<CategoriesState | null>(null);

// Loads every category once and shares it with the whole app
export function CategoriesProvider({ children }: { children: ReactNode }) {
  const state = useTable<Category>('categories', { orderBy: 'sort_order', ascending: true });
  return <CategoriesContext.Provider value={state}>{children}</CategoriesContext.Provider>;
}

export function useCategories(tracker: Tracker) {
  const state = useContext(CategoriesContext);
  if (!state) throw new Error('useCategories must be used inside CategoriesProvider');
  const { rows, loading, error, reload } = state;

  return useMemo(() => {
    const all = rows.filter((c) => c.tracker === tracker);
    return {
      all, // includes archived ones, so old entries keep their label
      active: all.filter((c) => !c.archived),
      byId: new Map(all.map((c) => [c.id, c])),
      loading,
      error,
      reload,
    };
  }, [rows, loading, error, reload, tracker]);
}

// After the last one, but before "Other", which starts at 99
export const nextSortOrder = (all: Category[]) =>
  Math.max(0, ...all.map((c) => c.sort_order).filter((n) => n < 98)) + 1;
