import { jsPDF } from "jspdf";
import { loadImage } from "./imageProcessor.js";

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

/**
 * Empaqueta todas las copias de los personajes generados en una o varias hojas A4
 * respetando la altura promedio en cm, el margen y el espaciado entre figuras.
 */
export function packCharactersIntoA4Pages(
  readyCharacters,
  { targetHeightCm = 7, marginMm = 10, gapMm = 5 } = {}
) {
  const usableWidth = A4_WIDTH_MM - marginMm * 2;
  const usableHeight = A4_HEIGHT_MM - marginMm * 2;
  const targetHeightMm = Math.max(25, Math.min(260, targetHeightCm * 10));

  // Expandimos cada personaje según su cantidad de copias
  const expanded = [];
  for (const char of readyCharacters) {
    const copies = Math.max(0, Number(char.copies) || 0);
    for (let c = 0; c < copies; c++) {
      let heightMm = targetHeightMm;
      let widthMm = heightMm * (char.aspectRatio || 0.75);

      if (widthMm > usableWidth) {
        const scale = usableWidth / widthMm;
        widthMm = usableWidth;
        heightMm = heightMm * scale;
      }
      if (heightMm > usableHeight) {
        const scale = usableHeight / heightMm;
        heightMm = usableHeight;
        widthMm = widthMm * scale;
      }

      expanded.push({
        character: char,
        copyIndex: c + 1,
        widthMm,
        heightMm,
      });
    }
  }

  if (expanded.length === 0) {
    return [];
  }

  const pages = [];
  let currentPage = { pageNumber: 1, placements: [] };
  let cursorX = marginMm;
  let cursorY = marginMm;
  let currentRowHeight = 0;

  for (const entry of expanded) {
    // ¿Entra en la fila actual?
    if (cursorX > marginMm && cursorX + entry.widthMm > A4_WIDTH_MM - marginMm + 0.01) {
      cursorX = marginMm;
      cursorY += currentRowHeight + gapMm;
      currentRowHeight = 0;
    }

    // ¿Entra verticalmente en la hoja actual?
    if (cursorY > marginMm && cursorY + entry.heightMm > A4_HEIGHT_MM - marginMm + 0.01) {
      pages.push(currentPage);
      currentPage = { pageNumber: pages.length + 1, placements: [] };
      cursorX = marginMm;
      cursorY = marginMm;
      currentRowHeight = 0;
    }

    currentPage.placements.push({
      xMm: cursorX,
      yMm: cursorY,
      widthMm: entry.widthMm,
      heightMm: entry.heightMm,
      character: entry.character,
      copyIndex: entry.copyIndex,
    });

    cursorX += entry.widthMm + gapMm;
    currentRowHeight = Math.max(currentRowHeight, entry.heightMm);
  }

  if (currentPage.placements.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

/**
 * Dibuja la vista previa de una hoja A4 en un <canvas> HTML manteniendo
 * las proporciones exactas de 210 × 297 mm.
 */
export async function renderPagePreviewToCanvas(
  canvas,
  page,
  { marginMm = 10, previewWidthPx = 420 } = {}
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = previewWidthPx / A4_WIDTH_MM;
  const previewHeightPx = Math.round(A4_HEIGHT_MM * scale);

  canvas.width = Math.round(previewWidthPx * dpr);
  canvas.height = Math.round(previewHeightPx * dpr);
  canvas.style.width = `${previewWidthPx}px`;
  canvas.style.height = `${previewHeightPx}px`;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  // Hoja blanca A4
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, previewWidthPx, previewHeightPx);

  // Guía visual sutil de margen de impresión (solo vista previa)
  ctx.save();
  ctx.strokeStyle = "#e2e8f0";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.strokeRect(
    marginMm * scale,
    marginMm * scale,
    (A4_WIDTH_MM - marginMm * 2) * scale,
    (A4_HEIGHT_MM - marginMm * 2) * scale
  );
  ctx.restore();

  // Cache de imágenes para copias repetidas
  const imageCache = new Map();
  for (const p of page.placements) {
    const src = p.character.processedDataUrl;
    if (!src) continue;
    if (!imageCache.has(src)) {
      imageCache.set(src, await loadImage(src));
    }
    const img = imageCache.get(src);
    ctx.drawImage(
      img,
      p.xMm * scale,
      p.yMm * scale,
      p.widthMm * scale,
      p.heightMm * scale
    );
  }
}

/**
 * Exporta todas las hojas A4 maquetadas a un archivo PDF a escala real (100%).
 */
export function exportPagesToPdf(pages, filename = "toppers-navidenos-A4.pdf") {
  if (!pages || pages.length === 0) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  pages.forEach((page, index) => {
    if (index > 0) {
      doc.addPage("a4", "portrait");
    }
    for (const p of page.placements) {
      if (!p.character.processedDataUrl) continue;
      doc.addImage(
        p.character.processedDataUrl,
        "PNG",
        p.xMm,
        p.yMm,
        p.widthMm,
        p.heightMm,
        undefined,
        "FAST"
      );
    }
  });

  doc.save(filename);
}
