"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/services/api";
import { dashboardService } from "@/src/services/dashboard";
import { geographyService } from "@/src/services/geography";
import type { CustomerLocation } from "@/src/types/dashboard";
import type { GeographicMap } from "@/src/types/geography";
import { exportMap } from "./exportMap";
import { formatCount, formatShare, pluralize } from "./format";
import GeoMap, { MapLegend } from "./GeoMap";
import type { LabelTarget } from "./placeLabels";
import RankingCard from "./RankingCard";
import {
  CAPITAL_CODE,
  SERVICE_STATE,
  STATE_CODE,
  summarizeCity,
  summarizeState,
  type CitySummary,
  type StateSummary,
} from "./summarizeLocations";

const STATE_LABELS = 5;
const NEIGHBORHOOD_LABELS = 4;
const CARD = "rounded-2xl border border-border bg-surface p-5 shadow-sm";

type Base = { locations: CustomerLocation[]; stateMap: GeographicMap; capitalMap: GeographicMap };
type Status = "loading" | "ready" | "missing" | "failed";

function Indicator({ title, value, badge, detail }: { title: string; value: string; badge?: string; detail: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm text-muted">{title}</span>
      <span className="flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight">{value}</span>
        {badge && <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-xs font-semibold">{badge}</span>}
      </span>
      <span className="text-xs text-muted">{detail}</span>
    </div>
  );
}

function Indicators({ state, capital }: { state: StateSummary; capital: CitySummary }) {
  // A maior zona da capital; sem clientes nela, o maior município.
  const zone = capital.zones[0]?.customers > 0 ? capital.zones[0] : null;
  const city = state.area.ranking[0];
  const concentration = zone
    ? { name: zone.name, detail: `${pluralize(zone.customers, "cliente", "clientes")} · ${formatShare(zone.customers, capital.area.total)} da capital` }
    : city
      ? { name: city.name, detail: `${pluralize(city.customers, "cliente", "clientes")} · ${formatShare(city.customers, state.area.total)} do estado` }
      : { name: "—", detail: "nenhum cliente no estado" };

  return (
    <section aria-label="Indicadores geográficos" className={`${CARD} grid gap-6 sm:grid-cols-2 xl:grid-cols-4`}>
      <Indicator title="Clientes cadastrados" value={formatCount(state.total)} detail={`em ${pluralize(state.states, "UF", "UFs")}`} />
      <Indicator
        title="Dentro da área de atendimento"
        value={formatCount(state.inside)}
        badge={formatShare(state.inside, state.total)}
        detail="estado do Rio de Janeiro"
      />
      <Indicator
        title="Fora da área de atendimento"
        value={formatCount(state.outside)}
        badge={formatShare(state.outside, state.total)}
        detail={pluralize(state.outsideStates, "UF", "UFs")}
      />
      <Indicator title="Maior concentração" value={concentration.name} detail={concentration.detail} />
    </section>
  );
}

function getCityLabels(map: GeographicMap, city: CitySummary): LabelTarget[] {
  if (city.zones.length > 0) {
    return city.zones.map((zone) => ({
      key: zone.name,
      x: zone.x,
      y: zone.y,
      lines: [zone.name, `${formatCount(zone.customers)} · ${formatShare(zone.customers, city.area.total)}`],
    }));
  }

  return map.content.shapes
    .filter((shape) => (city.area.counts.get(shape.name) ?? 0) > 0)
    .sort((a, b) => city.area.counts.get(b.name)! - city.area.counts.get(a.name)!)
    .slice(0, NEIGHBORHOOD_LABELS)
    .map((shape) => ({
      key: shape.name,
      x: shape.x,
      y: shape.y,
      lines: [`${shape.name} · ${formatCount(city.area.counts.get(shape.name)!)}`],
    }));
}

export default function GeographicIntelligence() {
  const [base, setBase] = useState<Base | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [refreshKey, setRefreshKey] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [cityCode, setCityCode] = useState<string | null>(null);
  const [cityMap, setCityMap] = useState<GeographicMap | null>(null);
  const [cityFailed, setCityFailed] = useState(false);
  const [lastCityCode, setLastCityCode] = useState<string | null>(null);
  const [exportFailed, setExportFailed] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [locations, stateMap, capitalMap] = await Promise.all([
          dashboardService.getCustomerLocations(),
          geographyService.getMap(STATE_CODE),
          geographyService.getMap(CAPITAL_CODE),
        ]);
        if (!cancelled) {
          setBase({ locations, stateMap, capitalMap });
          setStatus("ready");
        }
      } catch (error: unknown) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 404) {
          setStatus("missing");
          return;
        }
        console.error("Não foi possível carregar a inteligência geográfica.", error);
        setStatus("failed");
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  useEffect(() => {
    if (!cityCode) return;
    let cancelled = false;

    async function load(code: string) {
      try {
        const map = await geographyService.getMap(code);
        if (!cancelled) setCityMap(map);
      } catch (error: unknown) {
        console.error("Não foi possível carregar o mapa da cidade.", error);
        if (!cancelled) setCityFailed(true);
      }
    }

    void load(cityCode);
    return () => { cancelled = true; };
  }, [cityCode]);

  async function importMaps() {
    setImporting(true);
    setImportError(null);
    try {
      await geographyService.importMaps();
      setRefreshKey((key) => key + 1);
    } catch (error: unknown) {
      setImportError(error instanceof Error ? error.message : "Não foi possível baixar os mapas.");
    } finally {
      setImporting(false);
    }
  }

  if (status !== "ready" || !base) {
    return (
      <section aria-label="Inteligência geográfica" className="mx-auto w-full max-w-7xl">
        <div className={`${CARD} text-sm`}>
          {status === "missing" ? (
            <>
              <h2 className="text-base font-semibold">Mapas ainda não baixados</h2>
              <p className="mt-1 text-muted">
                Os limites de municípios e bairros do Rio de Janeiro são baixados do IBGE uma única vez. Nenhum dado de cliente é enviado.
              </p>
              <button
                type="button"
                disabled={importing}
                onClick={() => void importMaps()}
                className="mt-4 h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                {importing ? "Baixando..." : "Baixar mapas do IBGE"}
              </button>
              {importError && <p role="alert" className="mt-3 text-red-600">{importError}</p>}
            </>
          ) : (
            <p role="status" className="text-muted">
              {status === "failed" ? "Não foi possível carregar a inteligência geográfica." : "Carregando..."}
            </p>
          )}
        </div>
      </section>
    );
  }

  const state = summarizeState(base.locations, base.stateMap);
  const capital = summarizeCity(base.locations, base.capitalMap);
  const stateShapes = base.stateMap.content.shapes;
  const codeOf = (name: string) => stateShapes.find((shape) => shape.name === name)?.code ?? null;
  // Só abre cidade com cliente cadastrado.
  const topCity = state.area.ranking[0];
  const defaultCityCode = lastCityCode ?? (topCity ? codeOf(topCity.name) : null);

  function openCity(code: string | null) {
    if (!code) return;
    setExportFailed(false);
    setCityFailed(false);
    if (code !== cityMap?.code) setCityMap(null);
    setLastCityCode(code);
    setCityCode(code);
  }

  const isCity = cityCode !== null;
  const map = isCity ? (cityMap?.code === cityCode ? cityMap : null) : base.stateMap;
  const city = isCity && map ? summarizeCity(base.locations, map) : null;
  const area = isCity ? city?.area : state.area;
  const cityName = stateShapes.find((shape) => shape.code === cityCode)?.name ?? "";
  const max = !area ? 0 : isCity && !map?.content.hasNeighborhoods ? area.total : area.ranking[0]?.customers ?? 0;

  const labels: LabelTarget[] = !map
    ? []
    : city
      ? getCityLabels(map, city)
      : state.area.ranking.slice(0, STATE_LABELS).map((place) => {
        const shape = stateShapes.find((item) => item.name === place.name)!;
        return { key: place.name, x: shape.x, y: shape.y, lines: [`${place.name} · ${formatCount(place.customers)}`] };
      });

  async function download() {
    if (!svgRef.current) return;
    try {
      setExportFailed(false);
      await exportMap(svgRef.current, `clientes-${isCity ? cityName : SERVICE_STATE}.png`);
    } catch (error: unknown) {
      console.error("Não foi possível exportar o mapa.", error);
      setExportFailed(true);
    }
  }

  const levels = [
    { label: "Estado", active: !isCity, disabled: false, select: () => setCityCode(null) },
    { label: "Cidade", active: isCity, disabled: !isCity && !defaultCityCode, select: () => openCity(cityCode ?? defaultCityCode) },
  ];
  const hint = !isCity
    ? "Clique numa cidade com clientes para abrir; as demais ficam bloqueadas"
    : map?.content.hasNeighborhoods === false
      ? "O IBGE não publica os limites dos bairros deste município; os bairros dos cadastros estão na lista"
      : `Bairros coloridos pela quantidade de clientes${map?.content.zones.length ? "; o contorno marca as zonas" : ""}`;

  return (
    <section aria-label="Inteligência geográfica" className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div role="group" aria-label="Nível geográfico" className="flex gap-1 rounded-xl border border-border bg-surface p-1">
          {levels.map((level) => (
            <button
              key={level.label}
              type="button"
              aria-pressed={level.active}
              disabled={level.disabled}
              onClick={level.select}
              className={`h-9 rounded-lg px-4 text-sm font-semibold disabled:opacity-40 ${level.active ? "bg-primary text-primary-foreground" : "text-muted hover:bg-surface-muted"}`}
            >
              {level.label}
            </button>
          ))}
        </div>
        <span className="flex h-11 items-center rounded-lg border border-border bg-surface px-4 text-sm">
          Área de atendimento: {SERVICE_STATE}
        </span>
        <button
          type="button"
          disabled={!map}
          onClick={() => void download()}
          className="h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          Exportar mapa
        </button>
      </div>
      {exportFailed && <p role="alert" className="text-right text-sm text-red-600">Não foi possível exportar o mapa.</p>}

      <Indicators state={state} capital={capital} />

      <div className="grid gap-4 xl:grid-cols-3">
        <section aria-label="Mapa de clientes" className={`${CARD} min-w-0 xl:col-span-2`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <nav aria-label="Caminho no mapa" className="flex flex-wrap items-center gap-1.5 text-sm">
                {isCity ? (
                  <>
                    <button type="button" onClick={() => setCityCode(null)} className="text-muted underline-offset-2 hover:underline">
                      Rio de Janeiro (estado)
                    </button>
                    <span aria-hidden="true" className="text-muted">›</span>
                    <span aria-current="location">{cityName}</span>
                  </>
                ) : <span aria-current="location">Rio de Janeiro (estado)</span>}
              </nav>
              <h2 className="text-lg font-semibold">
                {isCity ? `Clientes por bairro · ${cityName}` : "Clientes por município · Rio de Janeiro"}
              </h2>
              <p className="text-xs text-muted">{hint}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <MapLegend max={max} />
              {!!map?.content.zones.length && (
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <span aria-hidden="true" className="w-4 border-t-2 border-foreground" />
                  Limite das zonas
                </span>
              )}
            </div>
          </div>
          <div className="mt-4">
            {map && area ? (
              <GeoMap
                key={map.code}
                svgRef={svgRef}
                content={map.content}
                label={`Mapa de clientes: ${pluralize(area.total, "cliente", "clientes")}`}
                counts={area.counts}
                max={max}
                onSelect={isCity ? undefined : (shape) => openCity(shape.code)}
                labels={labels}
              />
            ) : (
              <p role={cityFailed ? "alert" : "status"} className="py-24 text-center text-sm text-muted">
                {cityFailed ? "Não foi possível carregar o mapa desta cidade." : "Carregando mapa..."}
              </p>
            )}
          </div>
          {!!area?.unmatched && (
            <p className="mt-3 text-xs text-muted">
              {pluralize(area.unmatched, "cliente", "clientes")} com {isCity ? "bairro não reconhecido" : "cidade não reconhecida"} no endereço não {area.unmatched === 1 ? "aparece" : "aparecem"} no mapa.
            </p>
          )}
          {!!city?.zones.length && (
            <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {city.zones.map((zone) => (
                <div key={zone.name} className="rounded-xl bg-surface-muted p-3">
                  <dt className="text-xs text-muted">{zone.name}</dt>
                  <dd className="text-lg font-semibold">{formatCount(zone.customers)}</dd>
                  <dd className="text-xs text-muted">{formatShare(zone.customers, city.area.total)} da cidade</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <RankingCard
          className={`${CARD} flex min-w-0 flex-col`}
          title={isCity ? "Bairros com mais clientes" : "Municípios com mais clientes"}
          unit={isCity ? "% da cidade" : "% do estado"}
          places={area?.ranking ?? []}
          total={area?.total ?? 0}
          onSelectPlace={isCity ? undefined : (place) => openCity(codeOf(place.name))}
        />
      </div>
    </section>
  );
}
