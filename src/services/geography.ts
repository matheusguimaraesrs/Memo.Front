import type { GeographicMap } from "../types/geography";
import { api } from "./api";

export const geographyService = {
  getMap(code: string) {
    return api.get<GeographicMap>(`/geography/maps/${code}`);
  },

  importMaps() {
    return api.post<{ municipalities: number; withNeighborhoods: number }>("/geography/maps/import", {});
  },
};
