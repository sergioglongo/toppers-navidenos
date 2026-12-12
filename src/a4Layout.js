import { jsPDF } from "jspdf";
import { loadImage } from "./imageProcessor.js";

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

/**
 * Empaqueta personajes y cartelitos navideños en una o varias hojas A4.
 * Aprovecha primero los huecos libres de cada fila/hoja para ubicar cartelitos más compactos.
 */
export function packItemsIntoA4Pages(
  readyCharacters,
  signs = [],
  { targetHeightCm = 7, marginMm = 10, gapMm = 5, includeMirror = false } = {}
) {
  const usableWidth = A4_WIDTH_MM - marginMm * 2;
  const usableHeight = A4_HEIGHT_MM - marginMm * 2;
  const targetHeightMm = Math.max(25, Math.min(260, targetHeightCm * 10));

  const expandItem = (item, widthMm, heightMm) => {
    const list = [];
    const copies = Math.max(0, Number(item.copies) || 0);
    for (let c = 0; c < copies; c++) {
      list.push({
        item,
        copyIndex: c + 1,
        isMirrored: false,
        dataUrl: item.processedDataUrl,
        widthMm,
        heightMm,
      });
      if (includeMirror && item.mirroredDataUrl) {
        list.push({
          item,
          copyIndex: c + 1,
          isMirrored: true,
          dataUrl: item.mirroredDataUrl,
          widthMm,
          heightMm,
        });
      }
    }
    return list;
  };

  // 1. Expandimos personajes (ordenados primero porque son los más altos)
  const charEntries = [];
  for (const char of readyCharacters) {
    let heightMm = targetHeightMm;
    let widthMm = heightMm * (char.aspectRatio || 0.75);
    if (widthMm > usableWidth) {
      const scale = usableWidth / widthMm;
      widthMm = usableWidth;
      heightMm *= scale;
    }
    if (heightMm > usableHeight) {
      const scale = usableHeight / heightMm;
      heightMm = usableHeight;
      widthMm *= scale;
    }
    charEntries.push(...expandItem(char, widthMm, heightMm));
  }

  // 2. Expandimos cartelitos (tamaño definido por ancho en cm, ej. 6.5 cm)
  const signEntries = [];
  for (const sign of signs) {
    if (!sign.processedDataUrl) continue;
    let widthMm = Math.max(25, Math.min(usableWidth, (Number(sign.widthCm) || 6.5) * 10));
    let heightMm = widthMm / (sign.aspectRatio || 2.1);
    if (heightMm > usableHeight) {
      const scale = usableHeight / heightMm;
      heightMm = usableHeight;
      widthMm *= scale;
    }
    signEntries.push(...expandItem(sign, widthMm, heightMm));
  }

  if (charEntries.length === 0 && signEntries.length === 0) {
    return [];
  }

  // Empaquetado por estantes (shelves) con aprovechamiento de huecos existentes
  const pages = [];

  const createPage = () => ({
    pageNumber: pages.length + 1,
    shelves: [],
    placements: [],
  });

  const placeEntry = (entry) => {
    // Buscamos si entra en algún estante existente de las páginas ya creadas
    for (const page of pages) {
      for (const shelf of page.shelves) {
        const fitsWidth = shelf.nextX + entry.widthMm <= A4_WIDTH_MM - marginMm + 0.01;
        const fitsHeight = entry.heightMm <= shelf.height + 0.01;
        if (fitsWidth && fitsHeight) {
          page.placements.push({
            xMm: shelf.nextX,
            yMm: shelf.y,
            widthMm: entry.widthMm,
            heightMm: entry.heightMm,
            item: entry.item,
            copyIndex: entry.copyIndex,
            isMirrored: entry.isMirrored,
            dataUrl: entry.dataUrl,
          });
          shelf.nextX += entry.widthMm + gapMm;
          return;
        }
      }

      // Si no entró en un estante existente, probamos crear un nuevo estante debajo en esta misma página
      const lastShelf = page.shelves[page.shelves.length - 1];
      const nextY = lastShelf ? lastShelf.y + lastShelf.height + gapMm : marginMm;
      if (nextY + entry.heightMm <= A4_HEIGHT_MM - marginMm + 0.01) {
        const newShelf = {
          y: nextY,
          height: entry.heightMm,
          nextX: marginMm + entry.widthMm + gapMm,
        };
        page.shelves.push(newShelf);
        page.placements.push({
          xMm: marginMm,
          yMm: nextY,
          widthMm: entry.widthMm,
          heightMm: entry.heightMm,
          item: entry.item,
          copyIndex: entry.copyIndex,
          isMirrored: entry.isMirrored,
          dataUrl: entry.dataUrl,
        });
        return;
      }
    }

    // Si no entró en ninguna página existente, creamos una nueva hoja A4
    const newPage = createPage();
    newPage.shelves.push({
      y: marginMm,
      height: entry.heightMm,
      nextX: marginMm + entry.widthMm + gapMm,
    });
    newPage.placements.push({
      xMm: marginMm,
      yMm: marginMm,
      widthMm: entry.widthMm,
      heightMm: entry.heightMm,
      item: entry.item,
      copyIndex: entry.copyIndex,
      isMirrored: entry.isMirrored,
      dataUrl: entry.dataUrl,
    });
    pages.push(newPage);
  };

  for (const entry of charEntries) {
    placeEntry(entry);
  }
  for (const entry of signEntries) {
    placeEntry(entry);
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

  const imageCache = new Map();
  for (const p of page.placements) {
    const src = p.dataUrl || p.item?.processedDataUrl;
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
      const src = p.dataUrl || p.item?.processedDataUrl;
      if (!src) continue;
      doc.addImage(
        src,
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
