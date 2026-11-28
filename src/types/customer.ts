import type { PagedResponse } from "./pagination";

export const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type BrazilianState = (typeof BRAZILIAN_STATES)[number];

export interface CustomerAddress {
  postalCode: string;
  number: string;
  street: string;
  neighborhood: string;
  city: string;
  state: BrazilianState;
}

export interface Customer {
  id: string;
  name: string;
  address: CustomerAddress;
}

export interface CustomerInput {
  name: string;
  address: CustomerAddress;
}

export type CustomerPagedResponse = PagedResponse<Customer>;
