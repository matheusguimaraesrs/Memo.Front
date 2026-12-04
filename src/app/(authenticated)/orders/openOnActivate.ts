import type { KeyboardEvent, MouseEvent } from "react";

// Torna uma linha ou card clicável sem interferir nos botões e links que ele contém.
export function openOnActivate(open: () => void) {
  return {
    tabIndex: 0,
    onClick(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea")) return;
      open();
    },
    onKeyDown(event: KeyboardEvent) {
      if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      open();
    },
  };
}
