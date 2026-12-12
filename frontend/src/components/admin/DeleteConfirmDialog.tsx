import { EventItem } from '../../types/api';

interface DeleteConfirmDialogProps {
  event: EventItem | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteConfirmDialog({
  event,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-pine/45 backdrop-blur-xs px-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        className="w-full max-w-md rounded-3xl border border-pine/10 bg-surface p-6 space-y-4 text-pine shadow-2xl"
      >
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-crimson">
            DESTRUCTIVE ACTION
          </span>
          <h2 id="delete-dialog-title" className="font-display text-xl font-bold">
            Delete {event.eventCode}?
          </h2>
          <p className="text-sm text-muted">
            This will permanently remove <strong className="text-pine">{event.name}</strong> and
            any associated booking records.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="rounded-xl border border-pine/15 bg-linen px-4 py-2 text-xs font-semibold text-pine hover:bg-sand"
          >
            Keep Event
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void onConfirm()}
            className="rounded-xl bg-crimson px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white hover:opacity-90 disabled:opacity-50"
          >
            {isDeleting ? 'DELETING...' : 'DELETE EVENT'}
          </button>
        </div>
      </div>
    </div>
  );
}
