import type { PagedResponse } from "./pagination";

export interface Company {
  id: string;
  name: string;
  commissionPercentage: number;
}

export interface CompanyInput {
  name: string;
  commissionPercentage: number;
}

export type CompanyPagedResponse = PagedResponse<Company>;
