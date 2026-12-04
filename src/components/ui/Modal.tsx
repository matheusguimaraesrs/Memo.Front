"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

export default function Modal({ open, title, onClose, children, wide = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (backdropCloseTimerRef.current !== null) {
        clearTimeout(backdropCloseTimerRef.current);
        backdropCloseTimerRef.current = null;
      }
      dialog.removeAttribute("data-closing");
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.setAttribute("data-closing", "true");
      const duration = Number.parseFloat(
        getComputedStyle(dialog).getPropertyValue("--modal-close-duration"),
      );
      const closeDelay = Number.isFinite(duration) ? duration : 360;

      backdropCloseTimerRef.current = setTimeout(() => {
        if (dialog.open) dialog.close();
        dialog.removeAttribute("data-closing");
        backdropCloseTimerRef.current = null;
      }, closeDelay + (closeDelay > 10 ? 30 : 0));
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`modal-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${wide ? "max-w-5xl" : "max-w-lg"} overflow-y-auto border-0 bg-transparent p-0 text-foreground`}
    >
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
        <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </dialog>
  );
}
