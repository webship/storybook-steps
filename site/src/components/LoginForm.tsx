import { useState, type FormEvent } from 'react';

export interface LoginFormProps {
  /** The heading over the form. */
  heading?: string;
  /** Called with the user name when the form is sent with both fields filled. */
  onLogin?: (username: string) => void;
}

/** A sign-in form that checks its own fields. */
export const LoginForm = ({ heading = 'Sign in', onLogin }: LoginFormProps) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!username || !password) {
      setMessage({ text: 'Enter your user name and password.', error: true });
      return;
    }
    setMessage({ text: `Welcome, ${username}.`, error: false });
    onLogin?.(username);
  };

  return (
    <form className="ws-login" onSubmit={submit} noValidate>
      <h2>{heading}</h2>
      <label>
        User name
        <input name="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <button type="submit" className="ws-button ws-button--primary ws-button--medium">Sign in</button>
      {message && (
        <p role={message.error ? 'alert' : 'status'} className={`ws-login__message${message.error ? ' ws-login__message--error' : ''}`}>
          {message.text}
        </p>
      )}
    </form>
  );
};
