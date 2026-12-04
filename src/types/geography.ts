export type MapShape = {
  name: string;
  /** Código do município no IBGE; nulo para bairros. */
  code: string | null;
  zone: string | null;
  path: string;
  /** Ponto interno da região, para onde um rótulo aponta. */
  x: number;
  y: number;
};

export type MapContent = {
  viewBox: string;
  shapes: MapShape[];
  /** Contornos das zonas, quando a cidade é dividida em zonas. */
  outlines: string[];
  zones: { name: string; x: number; y: number }[];
  hasNeighborhoods: boolean;
};

export type GeographicMap = {
  code: string;
  name: string;
  content: MapContent;
};
