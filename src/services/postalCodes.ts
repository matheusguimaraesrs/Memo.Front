export interface PostalCodeAddress {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

interface ViaCepResponse {
  erro?: boolean;
  logradouro?: unknown;
  bairro?: unknown;
  localidade?: unknown;
  uf?: unknown;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export const postalCodesService = {
  async lookup(postalCode: string, signal?: AbortSignal): Promise<PostalCodeAddress | null> {
    let response: Response;
    try {
      response = await fetch(
        `https://viacep.com.br/ws/${encodeURIComponent(postalCode)}/json/`,
        { signal },
      );
    } catch {
      throw new Error("Não foi possível consultar o CEP. Tente novamente.");
    }

    if (!response.ok) {
      throw new Error("Não foi possível consultar o CEP. Tente novamente.");
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new Error("A resposta da consulta de CEP é inválida.");
    }

    if (typeof result !== "object" || result === null) {
      throw new Error("A resposta da consulta de CEP é inválida.");
    }

    const address = result as ViaCepResponse;
    if (address.erro === true) return null;
    if (typeof address.uf !== "string" || !/^[A-Z]{2}$/.test(address.uf)) {
      throw new Error("A consulta do CEP não retornou um estado válido.");
    }

    return {
      street: asString(address.logradouro),
      neighborhood: asString(address.bairro),
      city: asString(address.localidade),
      state: address.uf,
    };
  },
};
