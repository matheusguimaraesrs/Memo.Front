import type { ReactNode } from "react";
import Sidebar from "@/src/components/layout/Sidebar";
import ThemeSelector from "@/src/components/layout/ThemeSelector";

export default function AuthenticatedLayout({
    children,
} : {
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-screen bg-background text-foreground">
            <Sidebar />

            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-10 ml-3 flex h-16 shrink-0 items-center justify-between rounded-l-2xl border border-border bg-surface px-6 shadow-sm">
                    <span className="font-semibold text-foreground">Memo</span>
                    <ThemeSelector />
                </header>
                <main className="min-h-0 flex-1 bg-background p-6">{children}</main>
            </div>
        </div>
    );
}
