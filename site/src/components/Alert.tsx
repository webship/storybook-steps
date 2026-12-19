import { useState } from 'react';

export interface AlertProps {
  /** What kind of news the alert brings. */
  tone?: 'info' | 'success' | 'warning' | 'error';
  /** The short heading of the alert. */
  title: string;
  /** The sentence under the heading. */
  message: string;
  /** Shows a close button that hides the alert. */
  dismissible?: boolean;
  /** Called when the alert is closed. */
  onDismiss?: () => void;
}

/** A message about something that happened, or that needs attention. */
export const Alert = ({ tone = 'info', title, message, dismissible = false, onDismiss }: AlertProps) => {
  const [open, setOpen] = useState(true);
  if (!open) {
    return <p className="ws-alert__closed">The alert is closed.</p>;
  }
  return (
    <div className={`ws-alert ws-alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <div>
        <h3 className="ws-alert__title">{title}</h3>
        <p className="ws-alert__message">{message}</p>
      </div>
      {dismissible && (
        <button
          type="button"
          className="ws-alert__close"
          aria-label="Close the alert"
          onClick={() => {
            setOpen(false);
            onDismiss?.();
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
};
