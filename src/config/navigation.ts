export const navigationItems = [
  {
    href: "/home",
    label: "Visão geral",
    icon: "dashboard",
    tabs: [
      { href: "/home", label: "Desempenho geral" },
      { href: "/home/sellers", label: "Desempenho por vendedor" },
      { href: "/home/geographic-intelligence", label: "Inteligência geográfica" },
    ],
  },
  {
    href: "/orders",
    label: "Pedidos",
    icon: "orders",
    tabs: [
      { href: "/orders", label: "Pedidos" },
      { href: "/orders/kanban", label: "Kanban" },
    ],
  },
  { href: "/sales", label: "Vendas", icon: "sales" },
  { href: "/customers", label: "Clientes", icon: "users" },
  {
    href: "/products",
    label: "Produtos",
    icon: "package",
    tabs: [
      { href: "/products", label: "Produtos" },
      { href: "/products/price-tables", label: "Tabelas de preços" },
    ],
  },
  { href: "/companies", label: "Empresas", icon: "building" },
  { href: "/sellers", label: "Vendedores", icon: "seller" },
] as const;

export type NavigationIconName = (typeof navigationItems)[number]["icon"];
export type NavigationItem = (typeof navigationItems)[number];

export function isNavigationItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveNavigationItem(pathname: string) {
  return navigationItems.find(({ href }) =>
    isNavigationItemActive(pathname, href),
  );
}
