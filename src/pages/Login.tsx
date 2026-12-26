import { useState, type FormEvent } from 'react';
import { Wallet } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// Where Google and the email link send the user back to
const redirectTo = window.location.origin + import.meta.env.BASE_URL;

// A failed login comes back as ?error_description=... or #error_description=...
// Read once at load, before anything changes the URL.
const returnedError =
  new URLSearchParams(window.location.search).get('error_description') ??
  new URLSearchParams(window.location.hash.slice(1)).get('error_description');

export default function Login() {
  const [error, setError] = useState(returnedError);
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const signInWithGoogle = async () => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error) setError(error.message);
  };

  const sendEmailLink = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-[#6D28D9] to-[#8B5CF6] text-white shadow-lg shadow-violet-300">
        <Wallet size={38} aria-hidden="true" />
      </div>
      <h1 className="mt-6 text-3xl font-bold">Pocket Ledger</h1>
      <p className="mt-2 text-center text-slate-500">Your money, one tap away.</p>

      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={!isSupabaseConfigured}
        className="mt-10 flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl bg-white font-semibold shadow-md shadow-violet-100 disabled:opacity-60"
      >
        <GoogleLogo />
        Continue with Google
      </button>

      {isSupabaseConfigured && !showEmail && (
        <button type="button" onClick={() => setShowEmail(true)} className="mt-3 min-h-11 px-4 text-sm text-primary">
          Use email link instead
        </button>
      )}

      {showEmail && !sent && (
        <form onSubmit={sendEmailLink} className="mt-6 w-full space-y-3">
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            aria-label="Email address"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-violet-200 bg-white px-4"
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-12 w-full rounded-2xl bg-primary font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Sending…' : 'Email me a login link'}
          </button>
        </form>
      )}

      {sent && (
        <p role="status" className="mt-6 text-center text-sm text-slate-600">
          Link sent to {email}. Open it in this same browser.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-6 w-full rounded-2xl bg-red-50 p-4 text-center text-sm text-red-700">
          {error}
        </p>
      )}

      {!isSupabaseConfigured && (
        <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-center text-sm text-amber-800">
          Supabase is not connected yet. Create a <code>.env</code> file, then restart the dev server.
        </p>
      )}
    </main>
  );
}
