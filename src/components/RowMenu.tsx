import { Pencil, Trash2 } from 'lucide-react';
import Sheet from './Sheet';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

// Opens when a row is held down
export default function RowMenu({ open, title, onClose, onEdit, onDelete }: Props) {
  const item = 'flex min-h-12 w-full items-center gap-3 font-medium';
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <button type="button" className={item} onClick={onEdit}>
        <Pencil size={20} aria-hidden="true" /> Edit
      </button>
      <button type="button" className={`${item} text-expense`} onClick={onDelete}>
        <Trash2 size={20} aria-hidden="true" /> Delete
      </button>
    </Sheet>
  );
}
