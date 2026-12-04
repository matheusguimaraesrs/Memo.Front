import type { CustomerLocation } from "@/src/types/dashboard";
import type { GeographicMap, MapShape } from "@/src/types/geography";

export const SERVICE_STATE = "RJ";
export const STATE_CODE = "33";
export const CAPITAL_CODE = "3304557";

// Grafias usadas nos endereços que diferem do nome publicado pelo IBGE.
const CITY_ALIASES: Record<string, string> = {
  "parati": "paraty",
  "trajano de morais": "trajano de moraes",
  "buzios": "armacao dos buzios",
  "armacao de buzios": "armacao dos buzios",
};

const CAPITAL_ALIASES: Record<string, string> = {
  "freguesia ilha": "freguesia ilha do governador",
  "osvaldo cruz": "oswaldo cruz",
  "vila cosmos": "vila kosmos",
  "quintino": "quintino bocaiuva",
  "recreio": "recreio dos bandeirantes",
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function resolve(value: string, aliases: Record<string, string>) {
  const key = normalize(value);
  return aliases[key] ?? key;
}

export type Place = { name: string; tag: string; customers: number };

export type Area = {
  /** Clientes por nome de região, como no mapa. */
  counts: Map<string, number>;
  /** Locais com clientes, do maior para o menor. */
  ranking: Place[];
  total: number;
  /** Clientes cujo endereço não corresponde a nenhuma região do mapa. */
  unmatched: number;
};

type Entry = { key: string; customers: number };

function sortPlaces(places: Place[]) {
  return places.sort((a, b) => b.customers - a.customers || a.name.localeCompare(b.name, "pt-BR"));
}

function sumCustomers(entries: { customers: number }[]) {
  return entries.reduce((total, entry) => total + entry.customers, 0);
}

function buildArea(
  shapes: MapShape[],
  entries: Entry[],
  tagOf: (shape: MapShape) => string,
  aliases: Record<string, string>,
): Area {
  const shapeByKey = new Map(shapes.map((shape) => [normalize(shape.name), shape]));
  const counts = new Map<string, number>();
  let unmatched = 0;

  for (const entry of entries) {
    const shape = shapeByKey.get(resolve(entry.key, aliases));
    if (!shape) {
      unmatched += entry.customers;
      continue;
    }
    counts.set(shape.name, (counts.get(shape.name) ?? 0) + entry.customers);
  }

  const ranking = sortPlaces(shapes
    .filter((shape) => counts.has(shape.name))
    .map((shape) => ({ name: shape.name, tag: tagOf(shape), customers: counts.get(shape.name)! })));

  return { counts, ranking, total: sumCustomers(entries), unmatched };
}

/** Sem limites de bairros no mapa, o ranking usa os nomes escritos nos cadastros. */
function buildTypedArea(map: GeographicMap, locations: CustomerLocation[]): Area {
  const places = new Map<string, Place>();
  for (const location of locations) {
    const key = normalize(location.neighborhood);
    const place = places.get(key) ?? { name: location.neighborhood, tag: map.name, customers: 0 };
    place.customers += location.customers;
    places.set(key, place);
  }

  const total = sumCustomers(locations);
  return {
    counts: new Map([[map.content.shapes[0].name, total]]),
    ranking: sortPlaces([...places.values()]),
    total,
    unmatched: 0,
  };
}

export function summarizeState(locations: CustomerLocation[], stateMap: GeographicMap) {
  const inService = locations.filter((location) => location.state === SERVICE_STATE);
  const area = buildArea(
    stateMap.content.shapes,
    inService.map((location) => ({ key: location.city, customers: location.customers })),
    () => SERVICE_STATE,
    CITY_ALIASES,
  );
  const total = sumCustomers(locations);
  const outsideLocations = locations.filter((location) => location.state !== SERVICE_STATE);

  return {
    area,
    total,
    inside: area.total,
    outside: total - area.total,
    states: new Set(locations.map((location) => location.state)).size,
    outsideStates: new Set(outsideLocations.map((location) => location.state)).size,
  };
}

export function summarizeCity(locations: CustomerLocation[], cityMap: GeographicMap) {
  const cityKey = normalize(cityMap.name);
  const inCity = locations.filter((location) =>
    location.state === SERVICE_STATE && resolve(location.city, CITY_ALIASES) === cityKey);

  const area = cityMap.content.hasNeighborhoods
    ? buildArea(
      cityMap.content.shapes,
      inCity.map((location) => ({ key: location.neighborhood, customers: location.customers })),
      (shape) => shape.zone ?? cityMap.name,
      cityMap.code === CAPITAL_CODE ? CAPITAL_ALIASES : {},
    )
    : buildTypedArea(cityMap, inCity);

  const zones = cityMap.content.zones
    .map((zone) => ({
      ...zone,
      customers: sumCustomers(cityMap.content.shapes
        .filter((shape) => shape.zone === zone.name)
        .map((shape) => ({ customers: area.counts.get(shape.name) ?? 0 }))),
    }))
    .sort((a, b) => b.customers - a.customers);

  return { area, zones };
}

export type StateSummary = ReturnType<typeof summarizeState>;
export type CitySummary = ReturnType<typeof summarizeCity>;
