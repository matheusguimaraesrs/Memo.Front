export const navigationItems = [
  { href: "/home", label: "Visão geral", headerTitle: "Desempenho de vendas", icon: "dashboard" },
  { href: "/sales", label: "Vendas", icon: "sales" },
  { href: "/customers", label: "Clientes", icon: "users" },
  { href: "/products", label: "Produtos", icon: "package" },
  { href: "/price-tables", label: "Tabelas de preço", icon: "tag" },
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
