export type LabelTarget = { key: string; x: number; y: number; lines: string[] };

export type PlacedLabel = LabelTarget & {
  textX: number;
  textY: number;
  anchor: "start" | "middle" | "end";
};

type Offset = [number, number, PlacedLabel["anchor"]];

// Posições tentadas em volta do ponto.
const OFFSETS: Offset[] = [
  [0, -45, "middle"], [55, 45, "start"], [-55, 45, "end"], [65, -35, "start"], [-65, -35, "end"],
  [0, 65, "middle"], [100, 5, "start"], [-100, 5, "end"], [0, -95, "middle"],
  [110, 85, "start"], [-110, 85, "end"], [110, -85, "start"], [-110, -85, "end"],
  [0, 120, "middle"], [0, -140, "middle"], [70, 130, "start"], [-70, 130, "end"],
];
const CHARACTER_WIDTH = 7.8;
const LINE_HEIGHT = 17;
// Quanto vale, em distância, afastar o rótulo do centro em vez de aproximá-lo.
const OUTWARD_WEIGHT = 55;

type Segment = [number, number, number, number];

function cross([ax, ay, bx, by]: Segment, x: number, y: number) {
  return Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
}

function intersect(a: Segment, b: Segment) {
  return cross(a, b[0], b[1]) !== cross(a, b[2], b[3]) && cross(b, a[0], a[1]) !== cross(b, a[2], a[3]);
}

/** Posições mais curtas primeiro, preferindo as que levam o texto para fora do desenho. */
function sortOffsets(x: number, y: number, centerX: number, centerY: number) {
  const outX = x - centerX;
  const outY = y - centerY;
  const out = Math.hypot(outX, outY) || 1;
  const cost = ([dx, dy]: Offset) => {
    const length = Math.hypot(dx, dy);
    return length - (OUTWARD_WEIGHT * (dx * outX + dy * outY)) / (length * out);
  };
  return [...OFFSETS].sort((a, b) => cost(a) - cost(b));
}

/** Posiciona os rótulos sem sobreposição; o que não couber fica só no balão do mapa. */
export function placeLabels(targets: LabelTarget[], viewBox: string): PlacedLabel[] {
  const [, , width, height] = viewBox.split(" ").map(Number);
  const taken: { left: number; right: number; top: number; bottom: number }[] =
    targets.map((target) => ({ left: target.x - 5, right: target.x + 5, top: target.y - 5, bottom: target.y + 5 }));
  const placed: PlacedLabel[] = [];
  const leaders: Segment[] = [];

  for (const target of targets) {
    const textWidth = Math.max(...target.lines.map((line) => line.length)) * CHARACTER_WIDTH;
    for (const [dx, dy, anchor] of sortOffsets(target.x, target.y, width / 2, height / 2)) {
      const textX = target.x + dx;
      const textY = target.y + dy;
      const left = anchor === "start" ? textX : anchor === "end" ? textX - textWidth : textX - textWidth / 2;
      const box = {
        left,
        right: left + textWidth,
        top: textY - LINE_HEIGHT,
        bottom: textY + LINE_HEIGHT * (target.lines.length - 1) + 5,
      };
      const fits = box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height;
      const free = taken.every((other) =>
        box.right < other.left || box.left > other.right || box.bottom < other.top || box.top > other.bottom);
      const leader: Segment = [target.x, target.y, textX, textY];
      if (fits && free && !leaders.some((other) => intersect(leader, other))) {
        leaders.push(leader);
        taken.push(box);
        placed.push({ ...target, textX, textY, anchor });
        break;
      }
    }
  }

  return placed;
}
