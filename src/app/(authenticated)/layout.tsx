import type { ReactNode } from "react";
import Sidebar from "@/src/components/layout/Sidebar";
import Header from "@/src/components/layout/Header";

export default function AuthenticatedLayout({
    children,
} : {
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-screen bg-background text-foreground">
            <Sidebar />

            <div className="flex min-h-screen min-w-0 flex-1 flex-col">
                <Header />
                <main className="min-h-0 flex-1 bg-background px-6 pb-6 pt-10">{children}</main>
            </div>
        </div>
    );
}
