export type Tracker = 'expense' | 'income' | 'investment' | 'loan';

export interface Row {
  id: string;
  created_at: string;
}

export interface Category extends Row {
  tracker: Tracker;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  archived: boolean;
}

export interface Expense extends Row {
  amount: number;
  category_id: string;
  payment_method: string;
  note: string | null;
  spent_on: string;
  tz: string;
}

export interface Income extends Row {
  amount: number;
  category_id: string;
  note: string | null;
  received_on: string;
}

export interface Investment extends Row {
  name: string;
  category_id: string;
  institution: string | null;
  expected_rate: number | null;
  amount_invested: number;
  current_value: number | null;
  invested_on: string;
  maturity_on: string | null;
  note: string | null;
}

export interface Person extends Row {
  name: string;
  phone: string | null;
  note: string | null;
}

export type Direction = 'given' | 'taken';

export interface Loan extends Row {
  direction: Direction;
  person_id: string;
  category_id: string | null;
  principal: number;
  issued_on: string;
  due_on: string | null;
  status: 'open' | 'closed';
  note: string | null;
}

// A row of the loan_balances view
export interface LoanBalance extends Loan {
  person_name: string;
  label: string;
  repaid: number;
  outstanding: number;
}

export interface LoanPayment extends Row {
  loan_id: string;
  amount: number;
  paid_on: string;
  note: string | null;
}
