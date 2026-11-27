export interface Seller {
    id: string;
    name: string;
    login: string;

}

export interface SellerInput {
    name: string;
    login: string;
    password: string;
}

export interface SellerPagedResponse {
    items: Seller[];
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
}