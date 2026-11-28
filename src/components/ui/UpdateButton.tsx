interface UpdateButtonProps {
  onClick: () => void;
  label: string;
  disabled?: boolean;
}

export default function UpdateButton({
  onClick,
  label,
  disabled = false,
}: UpdateButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        <path d="m16 4 4 4" />
        <path d="M3 21h3l12.5-12.5a2.12 2.12 0 0 0-3-3L3 18v3Z" />
      </svg>
    </button>
  );
}
