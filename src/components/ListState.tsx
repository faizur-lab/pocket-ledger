import type { ReactNode } from 'react';
import EmptyState from './EmptyState';

interface Props {
  state: { loading: boolean; error: string | null; reload: () => Promise<void> };
  isEmpty: boolean;
  empty: ReactNode;
  children: ReactNode;
}

// Shows the error, loading or empty message, and the list itself when there is one
export default function ListState({ state, isEmpty, empty, children }: Props) {
  if (state.error) {
    return <EmptyState text={`Could not load: ${state.error}`} actionLabel="Try again" onAction={() => void state.reload()} />;
  }
  if (state.loading) return <p className="py-8 text-center text-slate-500">Loading…</p>;
  return isEmpty ? empty : children;
}
