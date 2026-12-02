import type { ReactNode } from "react";

interface DataTableProps {
  children: ReactNode;
}

export default function DataTable({ children }: DataTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="data-table w-full text-left text-sm">{children}</table>
    </div>
  );
}
