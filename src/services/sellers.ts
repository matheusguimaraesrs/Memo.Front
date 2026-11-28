import type {
    Seller,
    SellerInput,
    SellerPagedResponse,
} from "../types/seller"
import { api } from "./api";

export const sellersService = {
    
    getAll(page =1, pageSize = 10) {
        const params = new URLSearchParams({
            page: String(page),
            pageSize: String(pageSize),
        });
        return api.get<SellerPagedResponse>(`/sellers?${params}`);
    },

    getById(id: string) {
        return api.get<Seller>(`/sellers/${encodeURIComponent(id)}`);
    },

    create(data: SellerInput) {
        return api.post<string>("/sellers", data);
    },

    update(id: string, data: SellerInput) {
        return api.put<void>(`/sellers/${encodeURIComponent(id)}`, data);
    },

    delete(id: string) {
        return api.delete(`/sellers/${encodeURIComponent(id)}`);
    },
};