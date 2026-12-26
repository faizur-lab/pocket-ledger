import type { ReactNode } from 'react';

interface Props {
  label: string;
  disabled: boolean;
  onDelete?: () => void;
  children?: ReactNode;
}

// The save button at the bottom of every form, with an optional delete under it
export default function FormActions({ label, disabled, onDelete, children }: Props) {
  return (
    <div className="sticky bottom-0 space-y-2 bg-white pt-2">
      <button type="submit" disabled={disabled} className="min-h-12 w-full rounded-2xl bg-primary font-semibold text-white disabled:opacity-50">
        {label}
      </button>
      {children}
      {onDelete && (
        <button type="button" onClick={onDelete} className="min-h-11 w-full rounded-2xl font-semibold text-expense">
          Delete
        </button>
      )}
    </div>
  );
}
