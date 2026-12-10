import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CalendarDays,
  ChevronRight,
  Coffee,
  Compass,
  Droplets,
  Gift,
  Glasses,
  Headphones,
  Heart,
  Lamp,
  Package,
  PenTool,
  Sparkles,
  Tag,
  Watch,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';

const CATEGORY_ICON_MAP: Record<string, typeof Watch> = {
  'Merry Christmas': Gift,
  'New Year 2027': CalendarDays,
  'Curated Gifts': Sparkles,
  Timepieces: Watch,
  Audio: Headphones,
  Fragrance: Droplets,
  'Home & Coffee': Coffee,
  'Leather Goods': Briefcase,
  Lighting: Lamp,
  Eyewear: Glasses,
  Deskware: PenTool,
  'Travel Gear': Compass,
};

interface CategoryMenuListProps {
  onNavigate?: () => void;
}

export function CategoryMenuList({ onNavigate }: CategoryMenuListProps) {
  const { formatPrice } = useCart();
  const { categories, getCategoryCount, getCategoryPath } = useStore();

  return (
    <div className="flex flex-col bg-white py-2">
      <ul className="space-y-0.5 px-2">
        {categories.map((cat) => {
          const Icon = CATEGORY_ICON_MAP[cat.id] ?? Package;
          const count = getCategoryCount(cat.id);
          return (
            <li key={cat.id}>
              <Link
                to={getCategoryPath(cat.id)}
                onClick={onNavigate}
                className="group flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0047B3]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#0052CC]" />
                  <span className="truncate">{cat.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    ({count})
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0052CC]" />
                </span>
              </Link>
            </li>
          );
        })}

        <li>
          <Link
            to="/shop?saved=1"
            onClick={onNavigate}
            className="group flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0047B3]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Heart className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-red-600" />
              <span className="truncate">Saved Wishlist</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0052CC]" />
          </Link>
        </li>
      </ul>

      <div className="my-2 border-t border-slate-100" />

      <ul className="space-y-0.5 px-2">
        <li>
          <Link
            to="/shop"
            onClick={onNavigate}
            className="group flex min-h-[38px] items-center gap-3 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0047B3]"
          >
            <Tag className="h-4 w-4 shrink-0 text-[#E6A100]" />
            <span className="truncate">All {formatPrice(50, { compact: true })} Editions</span>
          </Link>
        </li>
        <li>
          <Link
            to="/about"
            onClick={onNavigate}
            className="group flex min-h-[38px] items-center gap-3 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0047B3]"
          >
            <Award className="h-4 w-4 shrink-0 text-[#E6A100]" />
            <span className="truncate">Our {formatPrice(50, { compact: true })} Standard</span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
