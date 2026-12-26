import type { LoanBalance } from '../lib/types';
import { useTable } from './useTable';

export const useLoans = () =>
  useTable<LoanBalance>('loan_balances', {
    orderBy: 'issued_on',
    reloadOn: ['loans', 'loan_payments', 'people'],
  });

// Outstanding on open loans, as a net per person. Positive means they owe you.
export function netByPerson(loans: LoanBalance[]) {
  const people = new Map<string, { id: string; name: string; net: number; open: number }>();
  for (const loan of loans) {
    const person = people.get(loan.person_id) ?? { id: loan.person_id, name: loan.person_name, net: 0, open: 0 };
    if (loan.status === 'open') {
      person.net += loan.direction === 'given' ? loan.outstanding : -loan.outstanding;
      person.open += 1;
    }
    people.set(loan.person_id, person);
  }
  return [...people.values()].sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.name.localeCompare(b.name));
}

export const outstandingTotal = (loans: LoanBalance[], direction: LoanBalance['direction']) =>
  loans.filter((l) => l.status === 'open' && l.direction === direction).reduce((sum, l) => sum + l.outstanding, 0);

// A loan closes itself once it is fully repaid, and reopens if a correction leaves money owing.
// A loan closed by hand with money still owing stays closed.
export function statusAfter(loan: LoanBalance, outstanding: number): LoanBalance['status'] {
  if (outstanding <= 0) return 'closed';
  return loan.status === 'closed' && loan.outstanding <= 0 ? 'open' : loan.status;
}
