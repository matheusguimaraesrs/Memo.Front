"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
    { href: "/home", label: "Início" },
    { href: "/products", label: "Produtos" },
    { href: "/customers", label: "Clientes" },
    { href: "/sellers", label: "Vendedores" },
    { href: "/companies", label: "Empresas" },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-zinc-200 bg-white">
            <link href="/home" className="border-b border-zinc-200 px-6 py-5 text-xl font-bold">
                memo
            </link>

            <nav aria-label="Navegação Principal" className="flex-1 space-y-1 p-3">
                {links.map(({ href, label }) => {
                    const active = pathname === href || pathname.startsWith(`${href}/`);

                    return (
                        <link 
                            key={href}
                            href={href}
                            aria-current={active ? "page" : undefined}
                            className={`block rounded-md px-3 py-2 text-sm ${
                                active ? "bg-zinc-100 font-semibold text-zinc-900" : "text-zinc-600 hover:bg-zinc-50"
                            }`
                        }>
                            {label}
                        </link>
                    );
                })}
            </nav>
        </aside>
    );
}