import {
  Baby, Bitcoin, Book, Briefcase, Building, Bus, Car, ChartCandlestick, ChartPie, Circle, Coffee, Dumbbell,
  Film, Fuel, Gem, Gift, GraduationCap, Handshake, HeartPulse, House, Landmark, Laptop, Map, PartyPopper,
  PawPrint, PiggyBank, Plane, Popcorn, Repeat, RotateCcw, ScrollText, Shield, Shirt, ShoppingBag,
  ShoppingBasket, Siren, Smartphone, Sparkles, Store, TrendingUp, User, Users, Utensils, Wifi, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '../lib/types';

// Icon names as stored in the database. Listed one by one so the build only includes these.
export const ICONS: Record<string, LucideIcon> = {
  circle: Circle, utensils: Utensils, 'shopping-basket': ShoppingBasket, coffee: Coffee, bus: Bus, car: Car,
  fuel: Fuel, plane: Plane, home: House, zap: Zap, wifi: Wifi, smartphone: Smartphone,
  'shopping-bag': ShoppingBag, shirt: Shirt, 'heart-pulse': HeartPulse, dumbbell: Dumbbell,
  'graduation-cap': GraduationCap, book: Book, user: User, users: Users, baby: Baby, 'paw-print': PawPrint,
  popcorn: Popcorn, film: Film, repeat: Repeat, gift: Gift, sparkles: Sparkles, wrench: Wrench,
  landmark: Landmark, briefcase: Briefcase, 'party-popper': PartyPopper, laptop: Laptop, store: Store,
  'trending-up': TrendingUp, building: Building, 'rotate-ccw': RotateCcw, 'scroll-text': ScrollText,
  'piggy-bank': PiggyBank, 'candlestick-chart': ChartCandlestick, 'pie-chart': ChartPie, gem: Gem,
  shield: Shield, map: Map, bitcoin: Bitcoin, handshake: Handshake, siren: Siren,
};

type Look = Pick<Category, 'icon' | 'color'>;

export default function CategoryIcon({ category, size = 40 }: { category?: Look; size?: number }) {
  const Icon = ICONS[category?.icon ?? 'circle'] ?? Circle;
  const color = category?.color ?? '#94A3B8';
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, color, backgroundColor: `${color}1F` }}
    >
      <Icon size={size * 0.5} />
    </span>
  );
}
