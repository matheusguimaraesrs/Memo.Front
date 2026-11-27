export type NavItem = {
    label: string;
    href: string;
    pathPrefix?: string;
    isDisabled?: boolean;
};

export type NavGroup = {
    label: string;
    items: NavItem[];
};

export const navGroups = [
    {
        label: "VISÃO",
        items: [{ label: "Início", href: "/home" }],
    },
    {
        label: "CADASTROS",
        items: [
            { label: "Produtos", href: "/products", isDisabled: true },
            { label: "Clientes", href: "/customers", isDisabled: true },
            { label: "Empresas", href: "/companies", isDisabled: true },
            { label: "Vendedores", href: "/sellers", isDisabled: true },
        ],
    },
] satisfies NavGroup[];

export function isNavItemActive(pathname: string, item: NavItem) : boolean {
    if (item.isDisabled)
        return false;

    const prefix = item.pathPrefix ?? item.href;
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
}