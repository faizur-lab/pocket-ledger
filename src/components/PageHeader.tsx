import { ChevronLeft, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  title: string;
  backTo?: string;
  addLabel?: string;
  onAdd?: () => void;
}

export default function PageHeader({ title, backTo, addLabel, onAdd }: Props) {
  return (
    <header className="mb-4 flex min-h-11 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center">
        {backTo && (
          <Link to={backTo} aria-label="Back" className="-ml-3 flex h-11 w-11 items-center justify-center text-primary">
            <ChevronLeft size={26} aria-hidden="true" />
          </Link>
        )}
        <h1 className="truncate text-2xl font-bold">{title}</h1>
      </div>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-violet-100 px-4 text-sm font-semibold text-primary"
        >
          <Plus size={18} aria-hidden="true" /> {addLabel}
        </button>
      )}
    </header>
  );
}
