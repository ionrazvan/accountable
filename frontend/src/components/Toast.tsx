/** A message about a change that couldn't be saved outside a form, with a way to try again. */
import { X } from 'lucide-react';
import { useSyncExternalStore } from 'react';

interface Message {
  text: string;
  retry?: () => void;
}

let message: Message | null = null;
const listeners = new Set<() => void>();

function set(next: Message | null) {
  message = next;
  listeners.forEach((listener) => listener());
}

export const notify = (text: string, retry?: () => void) => set({ text, retry });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function Toast() {
  const shown = useSyncExternalStore(subscribe, () => message);
  if (!shown) return null;
  return (
    <div
      role="alert"
      className="bg-midnight animate-pop fixed right-6 bottom-6 z-50 flex max-w-md items-center gap-4 rounded-2xl py-3 pr-3 pl-5 text-sm text-white shadow-xl"
    >
      <span>{shown.text}</span>
      {shown.retry && (
        <button
          type="button"
          className="btn btn-primary text-midnight shrink-0"
          onClick={() => {
            set(null);
            shown.retry!();
          }}
        >
          Try again
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        className="rounded-lg p-1.5 hover:bg-white/15"
        onClick={() => set(null)}
      >
        <X size={16} />
      </button>
    </div>
  );
}
