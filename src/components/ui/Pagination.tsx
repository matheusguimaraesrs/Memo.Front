interface PaginationProps {
  label: string;
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const buttonClassName =
  "min-w-7 rounded-md px-1.5 py-1 text-xs text-muted hover:bg-surface-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

export default function Pagination({ label, page, totalPages, onChange }: PaginationProps) {
  const lastPage = Math.max(totalPages, 1);
  const buttons = [
    { symbol: "<<", label: "Primeira página", target: 1, disabled: page <= 1 },
    { symbol: "<", label: "Página anterior", target: page - 1, disabled: page <= 1 },
    { symbol: ">", label: "Próxima página", target: page + 1, disabled: page >= lastPage },
    { symbol: ">>", label: "Última página", target: lastPage, disabled: page >= lastPage },
  ];

  function renderButton(button: (typeof buttons)[number]) {
    return (
      <button
        key={button.label}
        type="button"
        aria-label={button.label}
        title={button.label}
        disabled={button.disabled}
        onClick={() => onChange(button.target)}
        className={buttonClassName}
      >
        {button.symbol}
      </button>
    );
  }

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-start gap-1 text-sm text-muted">
      {buttons.slice(0, 2).map(renderButton)}
      <span className="px-2">Página {page} de {lastPage}</span>
      {buttons.slice(2).map(renderButton)}
    </nav>
  );
}
