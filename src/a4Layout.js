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

// Cache en memoria de versiones JPEG livianas (fondo blanco, ~300 DPI) para armar PDFs rápidos en iPhone
const printJpegCache = new Map();

function buildPrintJpegFromImage(img, maxSidePx = 1000) {
  const scale = Math.min(1, maxSidePx / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", 0.9);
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
      const loaded = await loadImage(src);
      imageCache.set(src, loaded);
      // Preparamos en segundo plano la versión JPEG liviana para que el clic en Descargar sea instantáneo
      if (!printJpegCache.has(src)) {
        try {
          printJpegCache.set(src, buildPrintJpegFromImage(loaded, 1000));
        } catch {
          // Si falla, exportPagesToPdf usará el PNG original
        }
      }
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

function isIOSDevice() {
  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  return (
    /iPad|iPhone|iPod/i.test(ua) ||
    (platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function submitIosPdfFallback(doc, safeFilename) {
  try {
    const dataUri = doc.output("datauristring");
    const base64 = dataUri.split(",")[1];
    if (base64) {
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/api/download-pdf";
      form.style.display = "none";

      const fileInput = document.createElement("input");
      fileInput.type = "hidden";
      fileInput.name = "filename";
      fileInput.value = safeFilename;
      form.appendChild(fileInput);

      const dataInput = document.createElement("input");
      dataInput.type = "hidden";
      dataInput.name = "pdfBase64";
      dataInput.value = base64;
      form.appendChild(dataInput);

      document.body.appendChild(form);
      form.submit();
      setTimeout(() => form.remove(), 1000);
      return;
    }
  } catch {
    // Fallback final a Data URL directo
  }

  const dataUri = doc.output("datauristring");
  const link = document.createElement("a");
  link.href = dataUri;
  link.download = safeFilename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Descarga un PDF permitiendo elegir dónde guardarlo cuando el navegador lo soporta:
 * - En PC (Chrome/Edge/Brave): abre el diálogo nativo "Guardar como..." (showSaveFilePicker).
 * - En iPhone/iPad (Safari iOS): abre el menú nativo Compartir / "Guardar en Archivos" (navigator.share),
 *   y si no está disponible usa el endpoint /api/download-pdf con cabeceras HTTP reales (sin blob: URLs).
 * - En Android / Firefox: crea Blob con MIME 'application/pdf', usa <a download> en DOM y revoca a los 15s.
 */
async function downloadPdfSafely(doc, filename = "toppers-navidenos-A4.pdf") {
  const safeFilename = filename.toLowerCase().endsWith(".pdf")
    ? filename
    : `${filename}.pdf`;

  const arrayBuffer = doc.output("arraybuffer");
  const pdfBlob = new Blob([arrayBuffer], { type: "application/pdf" });

  // 1. PC con File System Access API -> ventana nativa "Guardar como..."
  if (!isIOSDevice() && typeof window.showSaveFilePicker === "function") {
    try {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: safeFilename,
        types: [
          {
            description: "Documento PDF",
            accept: { "application/pdf": [".pdf"] },
          },
        ],
      });
      const writable = await fileHandle.createWritable();
      await writable.write(pdfBlob);
      await writable.close();
      return { status: "saved" };
    } catch (err) {
      if (err?.name === "AbortError") {
        return { status: "cancelled" };
      }
      // Si falla por política/contexto, seguimos al fallback de descarga directa
    }
  }

  // 2. iPhone / iPad -> Hoja nativa Compartir / "Guardar en Archivos", con fallback /api/download-pdf
  if (isIOSDevice()) {
    try {
      const pdfFile = new File([pdfBlob], safeFilename, { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: safeFilename,
        });
        return { status: "shared" };
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        return { status: "cancelled" };
      }
    }

    submitIosPdfFallback(doc, safeFilename);
    return { status: "downloaded" };
  }

  // 3. Fallback universal (Android / Firefox / Safari macOS): Blob + <a download> + revoke diferido 15s
  const blobUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = safeFilename;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 15000);

  return { status: "downloaded" };
}

/**
 * Exporta todas las hojas A4 maquetadas a un archivo PDF a escala real (100%).
 * Reutiliza imágenes mediante alias y usa JPEG 90% pre-aplanado sobre blanco
 * para que incluso proyectos de 15–30 fotos pesen ~1–2 MB y abran al instante en iPhone.
 */
export async function exportPagesToPdf(pages, filename = "toppers-navidenos-A4.pdf") {
  if (!pages || pages.length === 0) return { status: "empty" };

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Mapa de alias único por imagen para no duplicar bytes en copias repetidas
  const aliasBySrc = new Map();
  let aliasCounter = 0;

  pages.forEach((page, index) => {
    if (index > 0) {
      doc.addPage("a4", "portrait");
    }
    for (const p of page.placements) {
      const src = p.dataUrl || p.item?.processedDataUrl;
      if (!src) continue;

      let alias = aliasBySrc.get(src);
      if (!alias) {
        alias = `img_${++aliasCounter}`;
        aliasBySrc.set(src, alias);
      }

      const cachedJpeg = printJpegCache.get(src);
      if (cachedJpeg) {
        doc.addImage(
          cachedJpeg,
          "JPEG",
          p.xMm,
          p.yMm,
          p.widthMm,
          p.heightMm,
          alias,
          "FAST"
        );
      } else {
        doc.addImage(
          src,
          "PNG",
          p.xMm,
          p.yMm,
          p.widthMm,
          p.heightMm,
          alias,
          "FAST"
        );
      }
    }
  });

  return downloadPdfSafely(doc, filename);
}
