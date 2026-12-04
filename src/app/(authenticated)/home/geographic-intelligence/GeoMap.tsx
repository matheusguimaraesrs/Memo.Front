"use client";

import { useState, type KeyboardEvent, type MouseEvent, type Ref } from "react";
import type { MapContent, MapShape } from "@/src/types/geography";
import { formatCount, pluralize } from "./format";
import { placeLabels, type LabelTarget, type PlacedLabel } from "./placeLabels";

export const MAP_STEPS = 5;

/** Escala logarítmica: uma região dominante não deixa todas as outras com a mesma cor. */
function getFill(customers: number, max: number) {
  if (customers === 0) return "var(--map-empty)";
  const step = max <= 1 ? MAP_STEPS : 1 + Math.min(MAP_STEPS - 1, Math.floor((Math.log(customers) / Math.log(max)) * MAP_STEPS));
  return `var(--map-${step})`;
}

type Tooltip = { title: string; detail: string; x: number; y: number };

type GeoMapProps = {
  content: MapContent;
  label: string;
  counts: Map<string, number>;
  max: number;
  /** Quando informado, as regiões com clientes abrem o próximo nível; as demais ficam bloqueadas. */
  onSelect?: (shape: MapShape) => void;
  labels: LabelTarget[];
  svgRef: Ref<SVGSVGElement>;
};

function Callout({ label }: { label: PlacedLabel }) {
  // A linha para antes do texto: acima dele, abaixo dele ou ao lado.
  const above = label.textY < label.y;
  const centered = label.anchor === "middle";
  const endX = centered ? label.textX : label.textX + (label.anchor === "start" ? -4 : 4);
  const endY = centered
    ? above ? label.textY + (label.lines.length - 1) * 17 + 7 : label.textY - 17
    : label.textY - 4;

  return (
    <g>
      <line x1={label.x} y1={label.y} x2={endX} y2={endY} style={{ stroke: "var(--muted)", strokeWidth: 1 }} />
      <circle cx={label.x} cy={label.y} r={3} style={{ stroke: "var(--surface)", strokeWidth: 1 }} />
      {label.lines.map((line, index) => (
        <text
          key={index}
          x={label.textX}
          y={label.textY + index * 17}
          textAnchor={label.anchor}
          style={{
            fill: index === 0 ? "var(--foreground)" : "var(--muted)",
            fontSize: index === 0 ? 14 : 12,
            fontWeight: index === 0 ? 600 : 400,
            stroke: "var(--surface)",
            strokeWidth: 3,
            strokeLinejoin: "round",
            paintOrder: "stroke",
          }}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

export default function GeoMap({ content, label, counts, max, onSelect, labels, svgRef }: GeoMapProps) {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  function showTooltip(shape: MapShape, event: MouseEvent<SVGPathElement>) {
    const bounds = event.currentTarget.ownerSVGElement!.closest("[data-map-frame]")!.getBoundingClientRect();
    const customers = counts.get(shape.name) ?? 0;
    setTooltip({
      title: shape.zone ? `${shape.name} · ${shape.zone}` : shape.name,
      detail: customers === 0 ? "Sem clientes" : pluralize(customers, "cliente", "clientes"),
      // Mantém o balão inteiro dentro do quadro do mapa.
      x: Math.min(Math.max(event.clientX - bounds.left, 120), bounds.width - 120),
      y: event.clientY - bounds.top,
    });
  }

  return (
    <div data-map-frame className="relative">
      <svg ref={svgRef} viewBox={content.viewBox} role="group" aria-label={label} className="mx-auto h-auto max-h-[640px] w-full overflow-visible">
        {content.shapes.map((shape) => {
          const customers = counts.get(shape.name) ?? 0;
          const select = onSelect && customers > 0 ? () => onSelect(shape) : undefined;
          return (
            <path
              key={`${shape.code ?? shape.zone ?? ""}${shape.name}`}
              d={shape.path}
              style={{ fill: getFill(customers, max), stroke: "var(--surface)", strokeWidth: 0.8 }}
              className={select ? "cursor-pointer outline-none hover:brightness-110 focus-visible:brightness-125" : "cursor-default"}
              role={select ? "button" : undefined}
              tabIndex={select ? 0 : undefined}
              aria-label={select ? `Abrir ${shape.name}: ${pluralize(customers, "cliente", "clientes")}` : undefined}
              onClick={select}
              onKeyDown={select && ((event: KeyboardEvent) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                select();
              })}
              onMouseMove={(event) => showTooltip(shape, event)}
              onMouseLeave={() => setTooltip(null)}
            />
          );
        })}
        {content.outlines.map((outline, index) => (
          <path key={index} d={outline} pointerEvents="none" style={{ fill: "none", stroke: "var(--foreground)", strokeWidth: 1.4 }} />
        ))}
        <g pointerEvents="none" style={{ fill: "var(--foreground)" }}>
          {placeLabels(labels, content.viewBox).map((placed) => <Callout key={placed.key} label={placed} />)}
        </g>
      </svg>

      {tooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 w-max max-w-60 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg"
          style={{ left: tooltip.x, top: tooltip.y - 10 }}
        >
          <p className="font-semibold">{tooltip.title}</p>
          <p className="text-muted">{tooltip.detail}</p>
        </div>
      )}
    </div>
  );
}

export function MapLegend({ max }: { max: number }) {
  return (
    <div className="flex items-center gap-1 text-xs text-muted">
      <span className="mr-2 flex items-center gap-1.5">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "var(--map-empty)" }} />
        Sem clientes
      </span>
      <span>1</span>
      {Array.from({ length: MAP_STEPS }, (_, index) => (
        <span key={index} aria-hidden="true" className="h-2.5 w-5 rounded-sm" style={{ backgroundColor: `var(--map-${index + 1})` }} />
      ))}
      <span>{formatCount(Math.max(max, 1))}</span>
    </div>
  );
}
