interface Props {
  text: string;
  actionLabel: string;
  onAction: () => void;
}

export default function EmptyState({ text, actionLabel, onAction }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-8 text-center shadow-md shadow-violet-100">
      <p className="text-slate-500">{text}</p>
      <button type="button" onClick={onAction} className="min-h-11 rounded-2xl bg-violet-100 px-5 font-semibold text-primary">
        {actionLabel}
      </button>
    </div>
  );
}
