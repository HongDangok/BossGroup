export type NavItem = {
  key: string;
  href?: string;
  permission?: string;
  soon?: boolean;
};

export type NavSection = {
  key: string;
  items: NavItem[];
};

export const ADMIN_NAV: NavSection[] = [
  {
    key: "overview",
    items: [{ key: "dashboard", href: "/dashboard" }],
  },
  {
    key: "sales",
    items: [
      { key: "takeoffs", href: "/takeoffs", permission: "takeoff.create" },
      { key: "newTakeoff", href: "/takeoff/new", permission: "takeoff.create" },
      { key: "takeoffDrawing", href: "/takeoff/drawing", permission: "takeoff.create" },
      { key: "quotations", href: "/quotations", permission: "quotation.read" },
    ],
  },
  {
    key: "catalog",
    items: [
      { key: "systems", href: "/catalog/systems", permission: "catalog.read" },
      { key: "glass", href: "/catalog/glass", permission: "catalog.read" },
      { key: "panels", href: "/catalog/panels", permission: "catalog.read" },
      { key: "accessories", href: "/catalog/accessories", permission: "catalog.read" },
    ],
  },
  {
    key: "engineering",
    items: [{ key: "rules", href: "/rules", permission: "rule.read" }],
  },
  {
    key: "production",
    items: [
      { key: "cutting", soon: true },
      { key: "orders", soon: true },
      { key: "production", soon: true },
    ],
  },
  {
    key: "warehouse",
    items: [
      { key: "inventory", soon: true },
      { key: "purchasing", soon: true },
    ],
  },
  {
    key: "insights",
    items: [{ key: "reports", soon: true }],
  },
  {
    key: "system",
    items: [
      { key: "accounts", href: "/accounts", permission: "admin.user" },
      { key: "settings", href: "/settings" },
    ],
  },
];

export const DEALER_NAV: NavSection[] = [
  {
    key: "overview",
    items: [{ key: "dealerDashboard", href: "/dealer" }],
  },
  {
    key: "sales",
    items: [
      { key: "dealerTakeoff", href: "/dealer/takeoff/new", permission: "takeoff.create" },
      { key: "dealerQuotations", href: "/dealer/quotations", permission: "quotation.read" },
    ],
  },
  {
    key: "catalog",
    items: [{ key: "dealerCatalog", href: "/dealer/catalog", permission: "catalog.read" }],
  },
  {
    key: "system",
    items: [{ key: "settings", href: "/dealer/settings" }],
  },
];

export function navFor(variant: "admin" | "dealer"): NavSection[] {
  return variant === "dealer" ? DEALER_NAV : ADMIN_NAV;
}
