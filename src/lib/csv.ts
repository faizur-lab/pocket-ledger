import { supabase } from './supabase';
import type { Category, Person } from './types';
import { zip } from './zip';

type Values = Record<string, unknown>;

// The API returns a limited number of rows per request, so keep asking until none are left
async function fetchAll<T = Values>(table: string): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('created_at')
      .order('id')
      .range(rows.length, rows.length + 999);
    if (error) throw new Error(error.message || 'could not reach the database.');
    if (data.length === 0) return rows;
    rows.push(...(data as T[]));
  }
}

const cell = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// Columns come from the data, so columns added to the database later are exported too.
// The mark at the start tells Excel the file is UTF-8, which Bangla text needs.
export const toCSV = (rows: Values[]) => {
  const columns = Object.keys(rows[0]);
  return `\uFEFF${[columns, ...rows.map((row) => columns.map((c) => row[c]))].map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
};

// One CSV per table in a single zip, because phones often block several downloads at once.
// If any table fails to load, nothing is returned, so a backup is never silently incomplete.
export async function exportAll() {
  const [categories, people, expenses, incomes, investments, loans, payments] = await Promise.all([
    fetchAll<Category>('categories'),
    fetchAll<Person>('people'),
    fetchAll('expenses'),
    fetchAll('incomes'),
    fetchAll('investments'),
    fetchAll('loan_balances'), // the loans table plus person, repaid and outstanding
    fetchAll('loan_payments'),
  ]);

  const categoryNames = new Map<unknown, string>(categories.map((c) => [c.id, c.name]));
  const loanLabels = new Map(loans.map((l) => [l.id, l.label]));
  const withCategory = (rows: Values[]) => rows.map((r) => ({ category: categoryNames.get(r.category_id), ...r }));

  const tables: [string, Values[]][] = [
    ['expenses', withCategory(expenses)],
    ['incomes', withCategory(incomes)],
    ['investments', withCategory(investments)],
    ['loans', withCategory(loans)],
    ['loan_payments', payments.map((p) => ({ loan: loanLabels.get(p.loan_id), ...p }))],
    ['people', people.map((p) => ({ ...p }))],
    ['categories', categories.map((c) => ({ ...c }))],
  ];
  const filled = tables.filter(([, rows]) => rows.length > 0);

  return {
    blob: zip(filled.map(([name, rows]) => ({ name: `${name}.csv`, text: toCSV(rows) }))),
    entries: expenses.length + incomes.length + investments.length + loans.length + payments.length,
  };
}

export function download(blob: Blob, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  // Give the browser time to start reading the file
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
