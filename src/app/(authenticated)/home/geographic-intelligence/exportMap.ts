const STYLE_PROPERTIES = [
  "fill", "stroke", "stroke-width", "stroke-dasharray", "paint-order", "stroke-linejoin",
  "font-family", "font-size", "font-weight",
];

/** Baixa o mapa em PNG, com as cores do tema em uso. */
export async function exportMap(svg: SVGSVGElement, fileName: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const originals = svg.querySelectorAll("*");
  // As cores vêm de variáveis CSS, que não existem fora da página.
  clone.querySelectorAll("*").forEach((element, index) => {
    const computed = getComputedStyle(originals[index]);
    element.setAttribute(
      "style",
      STYLE_PROPERTIES.map((property) => `${property}:${computed.getPropertyValue(property)}`).join(";"),
    );
  });

  const box = svg.getBBox();
  const padding = 24;
  const width = box.width + padding * 2;
  const height = box.height + padding * 2;
  clone.setAttribute("viewBox", `${box.x - padding} ${box.y - padding} ${width} ${height}`);
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.removeAttribute("style");

  const source = new XMLSerializer().serializeToString(clone);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await image.decode();

  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponível.");
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim();
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
}
