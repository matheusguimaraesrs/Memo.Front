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
  address: CustomerAddress;
}

export interface CustomerInput {
  name: string;
  address: CustomerAddress;
}

export type CustomerPagedResponse = PagedResponse<Customer>;
