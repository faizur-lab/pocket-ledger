import type { Person } from '../lib/types';
import { useTable } from './useTable';

export const usePeople = () => useTable<Person>('people', { orderBy: 'name', ascending: true });
