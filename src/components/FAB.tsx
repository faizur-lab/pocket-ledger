import { Plus } from 'lucide-react';

export default function FAB({ onClick }: { onClick: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md justify-end px-4">
      <button
        type="button"
        onClick={onClick}
        aria-label="Add expense"
        className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-[#6D28D9] to-[#8B5CF6] text-white shadow-lg shadow-violet-400/50 active:scale-95"
      >
        <Plus size={28} aria-hidden="true" />
      </button>
    </div>
  );
}
