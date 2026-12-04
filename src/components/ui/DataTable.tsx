import type { ReactNode } from "react";

interface DataTableProps {
  children: ReactNode;
  /** Usa larguras de coluna fixas, para alinhar tabelas empilhadas; abaixo da largura mínima há rolagem. */
  fixedMinWidth?: string;
}

export default function DataTable({ children, fixedMinWidth }: DataTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table
        className={`data-table w-full text-left text-sm ${fixedMinWidth ? "table-fixed" : ""}`}
        style={fixedMinWidth ? { minWidth: fixedMinWidth } : undefined}
      >
        {children}
      </table>
    </div>
  );
}
