import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes } from 'react';
// One line-icon family: 24px grid, 1.7px round strokes, optical weight kept even across glyphs.
const iconPaths: Record<string, ReactNode> = {
  workout: (
    <>
      <rect x="2.75" y="9" width="2.5" height="6" rx="1" />
      <rect x="5.25" y="6.25" width="3.5" height="11.5" rx="1.25" />
      <rect x="15.25" y="6.25" width="3.5" height="11.5" rx="1.25" />
      <rect x="18.75" y="9" width="2.5" height="6" rx="1" />
      <path d="M8.75 12h6.5" />
    </>
  ),
  plan: (
    <>
      <path d="M8.5 4.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2h-1.5" />
      <rect x="8.5" y="2.75" width="7" height="3.5" rx="1.25" />
      <path d="m8.75 12 1.5 1.5 2.75-2.75M14.75 12.25h.5M8.75 17h6.5" />
    </>
  ),
  history: (
    <>
      <path d="M3.75 12a8.25 8.25 0 1 0 2.6-6" />
      <path d="M3.5 3.75v4.5H8" />
      <path d="M12 8v4.25l2.75 1.75" />
    </>
  ),
  settings: (
    <>
      <path d="M19.18 10.22L21.5 10.65L21.5 13.35L19.18 13.78A7.4 7.4 0 0 1 18.34 15.82L19.68 17.76L17.76 19.68L15.82 18.34A7.4 7.4 0 0 1 13.78 19.18L13.35 21.5L10.65 21.5L10.22 19.18A7.4 7.4 0 0 1 8.18 18.34L6.24 19.68L4.32 17.76L5.66 15.82A7.4 7.4 0 0 1 4.82 13.78L2.5 13.35L2.5 10.65L4.82 10.22A7.4 7.4 0 0 1 5.66 8.18L4.32 6.24L6.24 4.32L8.18 5.66A7.4 7.4 0 0 1 10.22 4.82L10.65 2.5L13.35 2.5L13.78 4.82A7.4 7.4 0 0 1 15.82 5.66L17.76 4.32L19.68 6.24L18.34 8.18A7.4 7.4 0 0 1 19.18 10.22Z" />
      <circle cx="12" cy="12" r="2.75" />
    </>
  ),
  arrow: <path d="M4.75 12h14.5M13.5 6.25 19.25 12l-5.75 5.75" />,
  check: <path d="m5 12.5 4.25 4.25L19 7" pathLength={1} />,
  plus: <path d="M12 5v14M5 12h14" />,
  camera: (
    <>
      <path d="M4.75 8.25a2 2 0 0 1 2-2h1.6l1.4-2h4.5l1.4 2h1.6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6.75a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="12.75" r="3.25" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 7.5v4.75l3 1.75" />
    </>
  ),
  back: <path d="M14.75 5.75 8.5 12l6.25 6.25" />,
  download: <path d="M12 3.75v11M7.25 10.25 12 15l4.75-4.75M4.75 19.75h14.5" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  up: <path d="m6.5 14.5 5.5-5.5 5.5 5.5" />,
  down: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
};
export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const known = name in iconPaths;
  return (
    <svg
      className={`icon icon-${known ? name : 'workout'}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {known ? iconPaths[name] : iconPaths.workout}
    </svg>
  );
}
export function Button({
  children,
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  return (
    <button {...props} className={`button ${variant} ${className}`}>
      {children}
    </button>
  );
}
/** Icon-only way back: a lime ‹ in a 48px round target; `label` names where it leads. */
export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      className="back-button"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Icon name="back" />
    </Button>
  );
}
/**
 * A name field whose text is a suggestion: selecting it empties the box for the user's own text.
 * Nothing changes until they type; if they leave it empty, the previous name comes back.
 */
export function NameInput({
  value,
  onValue,
  onFocus,
  onBlur,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string;
  onValue: (value: string) => void;
}) {
  // the name as it was when the field was selected; null while the field is not selected
  const [before, setBefore] = useState<string | null>(null);
  const [typed, setTyped] = useState(false);
  return (
    <input
      {...props}
      value={before !== null && !typed ? '' : value}
      onFocus={(e) => {
        setBefore(value);
        setTyped(false);
        onFocus?.(e);
      }}
      onChange={(e) => {
        setTyped(true);
        onValue(e.target.value);
      }}
      onBlur={(e) => {
        if (before !== null && typed && !e.target.value.trim()) onValue(before);
        setBefore(null);
        setTyped(false);
        onBlur?.(e);
      }}
    />
  );
}
export const FeedbackContext = createContext({ error: '', failed: false, retry: async () => {} });
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const feedback = useContext(FeedbackContext);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="dialog"
    >
      <div className="row between">
        <h2>{title}</h2>
        <Button variant="ghost" onClick={onClose} aria-label="Chiudi">
          <Icon name="close" />
        </Button>
      </div>
      {feedback.error && (
        <div role="alert" className="error-banner">
          <p>{feedback.error}</p>
          {feedback.failed && (
            <Button onClick={() => void feedback.retry()}>Riprova il salvataggio</Button>
          )}
        </div>
      )}
      {children}
    </dialog>
  );
}
export const number = (n: number) =>
  new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(n);
export const dateLabel = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
export const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
