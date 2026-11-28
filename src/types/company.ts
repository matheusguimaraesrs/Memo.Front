import type { PagedResponse } from "./pagination";

export interface Company {
  id: string;
  name: string;
  commission: number;
}

export interface CompanyInput {
  name: string;
  commission: number;
}

export type CompanyPagedResponse = PagedResponse<Company>;
