import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Row } from '../lib/types';

/* ---------- Writes: applied on screen first, undone if the database refuses ---------- */

type Change = { table: string; upsert?: Row; removeId?: string; confirmed: boolean };
const listeners = new Set<(change: Change) => void>();
const broadcast = (change: Change) => listeners.forEach((listener) => listener(change));

export class DbError extends Error {
  /** True when a row can't be deleted because others point to it */
  readonly inUse: boolean;
  constructor({ code, message }: { code?: string; message: string }) {
    const known: Record<string, string> = {
      '23505': 'that name is already used.',
      '23503': 'it is still used by other entries.',
    };
    super(known[code ?? ''] ?? (message || 'could not reach the database.'));
    this.inUse = code === '23503';
  }
}

export type NewRow<T extends Row> = Omit<T, keyof Row> & Partial<Row>;

export async function insertRow<T extends Row>(table: string, values: NewRow<T>): Promise<T> {
  const row = { id: crypto.randomUUID(), ...values };
  broadcast({ table, upsert: { created_at: new Date().toISOString(), ...row }, confirmed: false });
  let { data, error } = await supabase.from(table).insert(row).select().single();
  // This id is already there: an earlier try was saved but its reply got lost. Use the saved row.
  if (error?.code === '23505' && error.message.includes(`${table}_pkey`)) {
    ({ data, error } = await supabase.from(table).select().eq('id', row.id).single());
  }
  if (error) {
    broadcast({ table, removeId: row.id, confirmed: true });
    throw new DbError(error);
  }
  broadcast({ table, upsert: data, confirmed: true });
  return data;
}

export async function updateRow<T extends Row>(table: string, before: T, values: Partial<T>): Promise<T> {
  broadcast({ table, upsert: { ...before, ...values }, confirmed: false });
  const { data, error } = await supabase.from(table).update(values as object).eq('id', before.id).select().single();
  if (error) {
    broadcast({ table, upsert: before, confirmed: true });
    throw new DbError(error);
  }
  broadcast({ table, upsert: data, confirmed: true });
  return data;
}

export async function deleteRow<T extends Row>(table: string, row: T): Promise<void> {
  broadcast({ table, removeId: row.id, confirmed: false });
  const { error } = await supabase.from(table).delete().eq('id', row.id);
  if (error) {
    broadcast({ table, upsert: row, confirmed: true });
    throw new DbError(error);
  }
  broadcast({ table, removeId: row.id, confirmed: true });
}

/* ---------- Reads: every mounted useTable stays in step with the writes above ---------- */

interface Options {
  /** Column to sort by. Ties are broken by created_at. */
  orderBy: string;
  ascending?: boolean;
  /** Only rows where orderBy is between these two values, inclusive */
  from?: string;
  to?: string;
  /** For views: refetch when one of these tables changes */
  reloadOn?: string[];
}

export function useTable<T extends Row>(table: string, options: Options) {
  const { orderBy, ascending = false, from, to } = options;
  const reloadOn = options.reloadOn?.join(',') ?? '';
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const fetching = useRef(false);
  const stale = useRef(false);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    fetching.current = true;
    stale.current = false;
    let query = supabase.from(table).select('*');
    if (from) query = query.gte(orderBy, from);
    if (to) query = query.lte(orderBy, to);
    const { data, error } = await query.order(orderBy, { ascending }).order('created_at', { ascending });
    if (request !== latest.current) return; // a newer request has replaced this one
    fetching.current = false;
    if (stale.current) return void reload(); // something was saved while this was loading
    setError(error ? error.message || 'Could not reach the database' : null);
    if (!error) setRows(data as T[]);
    setLoading(false);
  }, [table, orderBy, ascending, from, to]);

  useEffect(() => {
    setRows([]);
    setLoading(true);
    void reload();
    return () => void latest.current++;
  }, [reload]);

  useEffect(() => {
    const value = (row: T) => row[orderBy as keyof T] as string | number;
    const compare = (a: T, b: T) => {
      const [x, y] = value(a) === value(b) ? [a.created_at, b.created_at] : [value(a), value(b)];
      return (x < y ? -1 : x > y ? 1 : 0) * (ascending ? 1 : -1);
    };
    const onChange = (change: Change) => {
      if (reloadOn.split(',').includes(change.table)) {
        if (change.confirmed) void reload();
        return;
      }
      if (change.table !== table) return;
      if (fetching.current && change.confirmed) stale.current = true;
      const row = change.upsert as T | undefined;
      const id = row?.id ?? change.removeId;
      setRows((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (row && (!from || value(row) >= from) && (!to || value(row) <= to)) next.push(row);
        return next.sort(compare);
      });
    };
    listeners.add(onChange);
    return () => void listeners.delete(onChange);
  }, [table, orderBy, ascending, from, to, reloadOn, reload]);

  return { rows, loading, error, reload };
}
