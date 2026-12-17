import {
  Activity,
  Apple,
  ClipboardList,
  Home,
  LineChart,
  ScanBarcode,
  Search,
  User,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Mobile bottom bar; Scan sits in the middle as the primary action. */
export const BOTTOM_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/nutrition", label: "Nutrition", icon: Apple },
  { href: "/scan", label: "Scan", icon: ScanBarcode },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/profile", label: "Profile", icon: User },
];

/** Desktop sidebar has room for everything. */
export const SIDEBAR_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Today",
    items: [
      { href: "/", label: "Home", icon: Home },
      { href: "/meals", label: "Today's meals", icon: UtensilsCrossed },
    ],
  },
  {
    title: "Food",
    items: [
      { href: "/search", label: "Search food", icon: Search },
      { href: "/nutrition", label: "Nutrition", icon: Apple },
    ],
  },
  {
    title: "You",
    items: [
      { href: "/body", label: "Body analysis", icon: Activity },
      { href: "/plan", label: "My plan", icon: ClipboardList },
      { href: "/progress", label: "Goals & progress", icon: LineChart },
      { href: "/profile", label: "Profile", icon: User },
    ],
  },
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
