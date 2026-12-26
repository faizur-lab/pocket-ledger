import { useMemo } from 'react';
import { useToast } from '../components/Toast';
import type { Row } from '../lib/types';
import { deleteRow, insertRow, updateRow, type NewRow } from './useTable';

// Writes that report their own result: a toast on success, and Retry or Undo where it helps.
// Each returns true if the database accepted the change.
export function useCrud<T extends Row>(table: string) {
  const toast = useToast();

  return useMemo(() => {
    const add = async (values: NewRow<T>, message = 'Saved'): Promise<boolean> => {
      // The id is chosen here so that Retry sends the same one and can't save the entry twice
      const row = { ...values, id: values.id ?? crypto.randomUUID() };
      try {
        await insertRow<T>(table, row);
        toast.success(message);
        return true;
      } catch (e) {
        toast.error(`Not saved: ${(e as Error).message}`, { label: 'Retry', run: () => void add(row, message) });
        return false;
      }
    };

    const edit = async (before: T, values: Partial<T>, message = 'Changes saved'): Promise<boolean> => {
      try {
        await updateRow(table, before, values);
        toast.success(message);
        return true;
      } catch (e) {
        toast.error(`Not saved: ${(e as Error).message}`, {
          label: 'Retry',
          run: () => void edit(before, values, message),
        });
        return false;
      }
    };

    const remove = async (row: T, message = 'Deleted', canUndo = true): Promise<boolean> => {
      try {
        await deleteRow(table, row);
        const undo = { label: 'Undo', run: () => void add(row as unknown as NewRow<T>, 'Restored') };
        toast.success(message, canUndo ? undo : undefined);
        return true;
      } catch (e) {
        toast.error(`Not deleted: ${(e as Error).message}`);
        return false;
      }
    };

    return { add, edit, remove };
  }, [table, toast]);
}
