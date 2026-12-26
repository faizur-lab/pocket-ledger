import { ChevronRight, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../components/Card';
import { useUser } from '../lib/auth';
import { getTimeZone } from '../lib/date';
import { supabase } from '../lib/supabase';

export default function Settings() {
  const user = useUser();
  const name = user.user_metadata.full_name as string | undefined;
  const avatar = user.user_metadata.avatar_url as string | undefined;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Settings</h1>
      <div className="space-y-4">
        <Card className="flex items-center gap-4">
          {avatar && (
            <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-12 w-12 rounded-full" />
          )}
          <div className="min-w-0">
            {name && <p className="truncate font-semibold">{name}</p>}
            <p className="truncate text-sm text-slate-500">{user.email}</p>
          </div>
        </Card>
        <Card className="flex items-center justify-between gap-4">
          <span className="font-semibold">Timezone</span>
          <span className="text-slate-500">{getTimeZone()}</span>
        </Card>
        <Card className="py-2!">
          {[
            { to: '/settings/categories', label: 'Manage categories' },
            { to: '/settings/people', label: 'People' },
          ].map(({ to, label }) => (
            <Link key={to} to={to} className="flex min-h-12 items-center justify-between font-semibold">
              {label}
              <ChevronRight size={20} className="text-slate-400" aria-hidden="true" />
            </Link>
          ))}
        </Card>
        {/* 'local' signs out this device only, so the phone stays logged in */}
        <button
          type="button"
          onClick={() => supabase.auth.signOut({ scope: 'local' })}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white font-semibold text-expense shadow-md shadow-violet-100"
        >
          <LogOut size={20} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  );
}
