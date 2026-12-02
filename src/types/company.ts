import type { PagedResponse } from "./pagination";

export interface Company {
  id: string;
  name: string;
  commissionPercentage: number;
}

export interface CompanyInput {
  name: string;
  commissionPercentage: number | null;
}

export type CompanyPagedResponse = PagedResponse<Company>;
