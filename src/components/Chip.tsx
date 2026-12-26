import type { ReactNode } from 'react';

interface Props {
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export default function Chip({ selected, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-left text-sm font-medium ${
        selected ? 'border-primary bg-violet-100 text-primary' : 'border-violet-100 bg-white text-slate-700'
      }`}
    >
      {children}
    </button>
  );
}
