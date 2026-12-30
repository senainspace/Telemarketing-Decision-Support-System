import { LogIn, PhoneCall } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { HOME, canAccess } from '../auth/routes';
import { ICON } from '../components/ui';
import { ThemeToggle } from '../layout/TopBar';

export default function Login() {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={HOME[user.role]} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login({ username, password });
      navigate(from && canAccess(u.role, from) ? from : HOME[u.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.failed'));
    } finally {
      setBusy(false);
    }
  };

  const input = 'input h-11';

  return (
    <div className="relative flex min-h-full items-center justify-center bg-app p-page">
      <div className="absolute right-4 top-3">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-[400px] flex-col gap-5">
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex size-10 items-center justify-center rounded-14 bg-lime text-on-lime">
            <PhoneCall size={18} strokeWidth={2} />
          </span>
          <span className="text-title font-semibold">{t('app.name')}</span>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4 rounded-26 bg-surface p-7">
          <div>
            <h1 className="text-2xl font-medium">{t('auth.title')}</h1>
            <p className="mt-1 text-xs text-ink-40">{t('auth.subtitle')}</p>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-40">
            {t('auth.username')}
            <input className={input} autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-40">
            {t('auth.password')}
            <input className={input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>

          {error && (
            <p className="rounded-14 bg-status-danger-bg px-3 py-2 text-xs text-status-danger" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary h-11" disabled={busy}>
            <LogIn size={ICON.sm} strokeWidth={ICON.stroke} />
            {busy ? t('auth.signingIn') : t('auth.signIn')}
          </button>
        </form>

      </div>
    </div>
  );
}
