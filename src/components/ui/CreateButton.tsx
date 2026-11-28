import type { ReactNode } from "react";

interface CreateButtonProps {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}

export default function CreateButton({
  onClick,
  children,
  disabled = false,
}: CreateButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}
