import type { ReactNode } from 'react';

// A titled block inside a form. Uses a group, not <label>, because it can hold several controls.
export default function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-semibold text-slate-600">{label}</p>
      {children}
    </div>
  );
}
