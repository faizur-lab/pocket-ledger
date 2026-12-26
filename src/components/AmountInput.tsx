interface Props {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  autoFocus?: boolean;
}

// Keeps digits and one decimal point: up to 10 digits and 2 decimals, the most the database stores.
const clean = (input: string) => {
  const western = input.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const [whole, ...rest] = western.replace(/[^\d.]/g, '').split('.');
  return whole.slice(0, 10) + (rest.length ? `.${rest.join('').slice(0, 2)}` : '');
};

export default function AmountInput({ value, onChange, label = 'Amount', autoFocus }: Props) {
  return (
    <label className="flex items-center justify-center gap-1 rounded-2xl bg-canvas px-4 py-3 text-4xl font-bold">
      <span className="text-primary">৳</span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        placeholder="0"
        value={value}
        onChange={(e) => onChange(clean(e.target.value))}
        data-autofocus={autoFocus || undefined}
        className="w-full min-w-0 bg-transparent outline-none placeholder:text-slate-300"
      />
    </label>
  );
}
