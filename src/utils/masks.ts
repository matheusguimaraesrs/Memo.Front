// Máscaras progressivas: formatam o que já foi digitado, sem separador sobrando no final.

export function maskCnpj(value: string) {
  // O CNPJ pode ter letras nas 12 primeiras posições.
  return value
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, 14)
    .replace(/^(.{2})(.)/, "$1.$2")
    .replace(/^(.{6})(.)/, "$1.$2")
    .replace(/^(.{10})(.)/, "$1/$2")
    .replace(/^(.{15})(.)/, "$1-$2");
}

export function maskCellPhone(value: string) {
  // Descarta o código do país em números colados como "+55 21 98765-4321".
  return value
    .replace(/^\s*\+55/, "")
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/^(\d{2})(\d)/, "($1) $2")
    .replace(/^(.{10})(\d)/, "$1-$2");
}

// Aplica a máscara direto no campo, mantendo o cursor depois do mesmo caractere.
export function applyMask(input: HTMLInputElement, mask: (value: string) => string) {
  const caret = input.selectionStart ?? input.value.length;
  const atEnd = caret === input.value.length;
  const typedBeforeCaret = input.value.slice(0, caret).replace(/[^0-9a-z]/gi, "").length;
  const masked = mask(input.value);

  input.value = masked;
  if (!atEnd) {
    let position = 0;
    for (let typed = 0; position < masked.length && typed < typedBeforeCaret; position++) {
      if (/[0-9a-z]/i.test(masked[position])) typed++;
    }
    input.setSelectionRange(position, position);
  }
  return masked;
}
