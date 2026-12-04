import type { PagedResponse } from "./pagination";

export interface CustomerAddress {
  postalCode: string;
  number: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface Customer {
  id: string;
  name: string;
  // Nulos em clientes cadastrados antes da inclusão desses campos.
  cnpj: string | null;
  contact: string | null;
  address: CustomerAddress;
}

export interface CustomerInput {
  name: string;
  cnpj: string;
  contact: string;
  address: CustomerAddress;
}

export type CustomerPagedResponse = PagedResponse<Customer>;
