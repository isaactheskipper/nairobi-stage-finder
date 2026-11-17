import { useState, type FormEvent } from 'react';
import { ThemeToggle } from './ui';

interface Props {
  notice: string | null;
  onSignIn: (email: string, password: string) => Promise<string | null>;
}

export function LoginScreen({ notice, onSignIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const message = await onSignIn(email.trim(), password);
    setBusy(false);
    if (message) setError(message);
    else setPassword('');
  };

  const message = error ?? notice;

  return (
    <main className="sa-login">
      <div className="sa-login__theme"><ThemeToggle /></div>
      <form className="sa-login__card" onSubmit={submit} noValidate={false}>
        <p className="sa-eyebrow">STAGE Nairobi · Mobility intelligence</p>
        <h1 className="sa-login__title">Analytics sign in</h1>
        <p className="sa-muted">Restricted to authorized STAGE administrators.</p>

        {message && (
          <p className="sa-alert" role="alert">
            {message}
          </p>
        )}

        <label className="sa-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="sa-field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="sa-btn sa-btn--primary" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
