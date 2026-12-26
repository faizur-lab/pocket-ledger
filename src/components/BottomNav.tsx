import { ChartPie, HandCoins, House, Receipt, TrendingUp } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const tabs = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/expenses', label: 'Expenses', Icon: Receipt },
  { to: '/income', label: 'Income', Icon: TrendingUp },
  { to: '/investments', label: 'Invest', Icon: ChartPie },
  { to: '/loans', label: 'Loans', Icon: HandCoins },
];

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_24px_rgba(109,40,217,0.10)]">
      <ul className="flex">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive ? 'text-primary' : 'text-slate-500'
                }`
              }
            >
              <Icon size={22} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
