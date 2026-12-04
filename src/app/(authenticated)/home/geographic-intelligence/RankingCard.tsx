import { formatCount, formatShare } from "./format";
import type { Place } from "./summarizeLocations";

const VISIBLE_PLACES = 6;

export default function RankingCard({ title, unit, places, total, onSelectPlace, className }: {
  title: string;
  unit: string;
  places: Place[];
  total: number;
  onSelectPlace?: (place: Place) => void;
  className: string;
}) {
  const max = places[0]?.customers ?? 0;
  return (
    <section aria-label="Ranking de concentração" className={className}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <span className="shrink-0 text-xs text-muted">{unit}</span>
      </div>
      {places.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Nenhum cliente localizado.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {places.slice(0, VISIBLE_PLACES).map((place) => {
            const content = (
              <>
                <span className="flex justify-between gap-2 text-sm">
                  <span>{place.name} <span className="text-muted">· {place.tag}</span></span>
                  <span className="whitespace-nowrap font-semibold">
                    {formatCount(place.customers)} <span className="font-normal text-muted">· {formatShare(place.customers, total)}</span>
                  </span>
                </span>
                <span aria-hidden="true" className="mt-2 block h-2 overflow-hidden rounded bg-surface-muted">
                  <span className="block h-full rounded" style={{ width: `${Math.max(3, (place.customers / max) * 100)}%`, backgroundColor: "var(--map-3)" }} />
                </span>
              </>
            );
            return (
              <li key={`${place.tag}${place.name}`}>
                {onSelectPlace
                  ? <button type="button" onClick={() => onSelectPlace(place)} className="block w-full rounded-lg text-left hover:bg-surface-muted">{content}</button>
                  : content}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
