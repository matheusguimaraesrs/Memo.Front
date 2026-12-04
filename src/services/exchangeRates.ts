import type { DollarQuote } from "../types/exchangeRate";
import { api } from "./api";

export const exchangeRatesService = {
  getDollarQuote() {
    return api.get<DollarQuote>("/exchange-rates/usd-brl");
  },
};
