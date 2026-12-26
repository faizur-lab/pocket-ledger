import { ArcElement, Chart, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { formatBDT } from '../lib/money';
import type { Category } from '../lib/types';
import CategoryIcon from './CategoryIcon';

Chart.register(ArcElement, Tooltip);

const MAX_SLICES = 6;
const REST = { name: 'Everything else', icon: 'circle', color: '#94A3B8' };

interface Props {
  title: string;
  /** Amount per category id */
  totals: Map<string, number>;
  categories: Map<string, Category>;
}

// Category colours are chosen by the user and can look alike, so the legend names
// every slice with its icon, amount and share instead of relying on colour.
export default function Donut({ title, totals, categories }: Props) {
  const sum = [...totals.values()].reduce((a, b) => a + b, 0);
  if (sum <= 0) return null;

  let items = [...totals]
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id, value]) => ({ look: categories.get(id) ?? REST, value }));
  if (items.length > MAX_SLICES) {
    const rest = items.slice(MAX_SLICES - 1).reduce((total, item) => total + item.value, 0);
    items = [...items.slice(0, MAX_SLICES - 1), { look: REST, value: rest }];
  }
  const share = (value: number) => {
    const percent = (value / sum) * 100;
    return percent < 1 ? '<1%' : `${Math.round(percent)}%`;
  };

  return (
    <div>
      <div className="relative mx-auto h-44 w-44">
        <Doughnut
          aria-label={`${title}: the list below has every value`}
          data={{
            labels: items.map((i) => i.look.name),
            datasets: [
              {
                data: items.map((i) => i.value),
                backgroundColor: items.map((i) => i.look.color),
                borderColor: '#ffffff',
                borderWidth: items.length > 1 ? 2 : 0,
              },
            ],
          }}
          options={{
            cutout: '72%',
            maintainAspectRatio: false,
            plugins: {
              tooltip: { callbacks: { label: (c) => ` ${formatBDT(c.parsed)} (${share(c.parsed)})` } },
            },
          }}
        />
        <div className="pointer-events-none absolute inset-0 -z-0 flex flex-col items-center justify-center">
          <span className="text-xs text-slate-500">Total</span>
          <span className="font-bold">{formatBDT(sum)}</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map(({ look, value }) => (
          <li key={look.name} className="flex items-center gap-3 text-sm">
            <CategoryIcon category={look} size={28} />
            <span className="min-w-0 flex-1 truncate">{look.name}</span>
            <span className="font-semibold">{formatBDT(value)}</span>
            <span className="w-10 text-right text-slate-500">{share(value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
