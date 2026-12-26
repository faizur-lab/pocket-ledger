const bdt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'BDT',
  currencyDisplay: 'narrowSymbol',
  maximumFractionDigits: 0,
});

// Lakh-style grouping, e.g. ৳1,25,000
export const formatBDT = (amount: number) => bdt.format(amount);

// Until a value is entered, an investment counts as worth what was put in
export const currentValue = (i: { amount_invested: number; current_value: number | null }) =>
  i.current_value ?? i.amount_invested;

// e.g. "+৳5,000 (+10%)"
export const formatGain = (invested: number, current: number) => {
  const gain = current - invested;
  const sign = gain > 0 ? '+' : '';
  const percent = invested > 0 ? ` (${sign}${((gain / invested) * 100).toFixed(1).replace(/\.0$/, '')}%)` : '';
  return `${sign}${formatBDT(gain)}${percent}`;
};
