import { useEffect, useState } from 'react';
import { Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../components/Card';
import { useUser } from '../lib/auth';
import { formatDate, todayISO } from '../lib/date';
import { supabase } from '../lib/supabase';

export default function Home() {
  const user = useUser();
  const firstName = (user.user_metadata.full_name as string | undefined)?.split(' ')[0];
  const [status, setStatus] = useState('Checking the database…');

  // Temporary login check. Phase 5 replaces it with the dashboard.
  useEffect(() => {
    supabase
      .from('categories')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) =>
        setStatus(error ? `Database error: ${error.message || 'request failed'}` : `${count} default categories ready`),
      );
  }, []);

  return (
    <>
      <header className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Hi{firstName ? `, ${firstName}` : ''}</h1>
          <p className="text-sm text-slate-500">
            {formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary shadow-md shadow-violet-100"
        >
          <Settings size={22} aria-hidden="true" />
        </Link>
      </header>
      <Card>
        <p className="font-semibold">You are logged in</p>
        <p className="mt-1 text-slate-500">{status}</p>
      </Card>
    </>
  );
}
