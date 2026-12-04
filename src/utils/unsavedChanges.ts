// Permite que links fora da tela confirmem antes de descartar um formulário alterado.
let unsaved = false;

export function setUnsavedChanges(value: boolean) {
  unsaved = value;
}

export function confirmDiscardChanges() {
  if (unsaved && !window.confirm("Descartar as alterações não salvas?")) return false;
  unsaved = false;
  return true;
}
