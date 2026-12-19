export interface ButtonProps {
  /** The text on the button. */
  label: string;
  /** How much the button stands out. */
  variant?: 'primary' | 'secondary' | 'danger';
  /** How big the button is. */
  size?: 'small' | 'medium' | 'large';
  /** A disabled button cannot be pressed. */
  disabled?: boolean;
  /** Called when the button is pressed. */
  onClick?: () => void;
}

/** A button for the one action a person takes next. */
export const Button = ({ label, variant = 'primary', size = 'medium', disabled = false, onClick }: ButtonProps) => (
  <button
    type="button"
    className={['ws-button', `ws-button--${variant}`, `ws-button--${size}`].join(' ')}
    disabled={disabled}
    onClick={onClick}
  >
    {label}
  </button>
);
