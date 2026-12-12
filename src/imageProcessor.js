/**
 * Carga una imagen desde Data URL o URL y devuelve un HTMLImageElement.
 */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Redimensiona una foto subida antes de enviarla a Gemini para mantener
 * payloads rápidos y nítidos (máximo 1280px en su lado mayor).
 */
export async function prepareUploadedFace(file, maxSide = 1280) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = "image/jpeg";
  const resizedDataUrl = canvas.toDataURL(outputMime, 0.92);
  const base64 = resizedDataUrl.split(",")[1];

  return {
    previewUrl: resizedDataUrl,
    base64,
    mimeType: outputMime,
    width,
    height,
  };
}

/**
 * Remueve el fondo blanco/claro exterior mediante flood-fill desde los 4 bordes,
 * preservando blancos interiores (ojos, dientes, peluche de Papá Noel, bastón).
 */
function removeExteriorBackground(ctx, width, height) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Muestreamos las 4 esquinas para detectar el color real de fondo
  const sampleCoords = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  let bgR = 255;
  let bgG = 255;
  let bgB = 255;
  let brightCorners = 0;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [x, y] of sampleCoords) {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] < 20) continue;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
    brightCorners++;
  }
  if (brightCorners > 0) {
    bgR = sumR / brightCorners;
    bgG = sumG / brightCorners;
    bgB = sumB / brightCorners;
  }

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const colorDist = (idx) => {
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const isBgPixel = (idx) => {
    const a = data[idx + 3];
    if (a < 20) return true;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const saturation = maxC - minC;
    // Fondo muy cercano al color de esquina y baja saturación
    return colorDist(idx) < 42 && saturation < 28 && maxC > 205;
  };

  const enqueue = (x, y) => {
    const pos = y * width + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (!isBgPixel(idx)) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const idx = pos * 4;
    data[idx + 3] = 0;

    const x = pos % width;
    const y = (pos - x) / width;

    if (x > 0) enqueue(x - 1, y);
    if (x < width - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < height - 1) enqueue(x, y + 1);
  }

  // Suavizado ligero de 1px en el borde de transición para evitar halo blanco duro
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const pos = y * width + x;
      if (visited[pos]) continue;
      const idx = pos * 4;
      if (data[idx + 3] === 0) continue;

      const touchesBg =
        visited[pos - 1] ||
        visited[pos + 1] ||
        visited[pos - width] ||
        visited[pos + width];

      if (touchesBg && colorDist(idx) < 68) {
        data[idx + 3] = Math.round(data[idx + 3] * 0.35);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Limpia píxeles con alfa residual muy bajo (útil en PNGs transparentes nativos)
 * y calcula el bounding box ajustado al personaje real.
 */
function findTightBounds(ctx, width, height) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const alpha = data[idx + 3];
      if (alpha < 18) {
        data[idx + 3] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, width, height };
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

/**
 * Crea una silueta sólida de un color dado a partir de un canvas con canal alfa.
 */
function createSilhouetteCanvas(sourceCanvas, fillColor) {
  const sil = document.createElement("canvas");
  sil.width = sourceCanvas.width;
  sil.height = sourceCanvas.height;
  const ctx = sil.getContext("2d");
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, sil.width, sil.height);
  return sil;
}

/**
 * Dibuja una silueta expandida en un radio circular para crear un contorno uniforme
 * tipo sticker / die-cut.
 */
function drawDilatedSilhouette(ctx, silhouette, offsetX, offsetY, radius, steps = 28) {
  if (radius <= 0) return;
  // Anillo intermedio para evitar huecos si el radio es grande
  const rings = radius > 12 ? [radius * 0.5, radius] : [radius];
  for (const r of rings) {
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const dx = Math.cos(angle) * r;
      const dy = Math.sin(angle) * r;
      ctx.drawImage(silhouette, offsetX + dx, offsetY + dy);
    }
  }
}

/**
 * Procesa la imagen generada por Gemini:
 * 1. Recorta el fondo si no es transparente nativo.
 * 2. Ajusta el encuadre exacto (bounding box) para que las medidas en cm sean precisas.
 * 3. Agrega borde blanco tipo sticker y, opcionalmente, una línea guía de corte gris suave.
 */
export async function processCharacterSticker(
  rawDataUrl,
  {
    isNativeTransparent = false,
    stickerBorderRatio = 0.032,
    showCutLine = true,
  } = {}
) {
  const img = await loadImage(rawDataUrl);

  const workCanvas = document.createElement("canvas");
  workCanvas.width = img.width;
  workCanvas.height = img.height;
  const workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
  workCtx.drawImage(img, 0, 0);

  if (!isNativeTransparent) {
    removeExteriorBackground(workCtx, workCanvas.width, workCanvas.height);
  }

  const bounds = findTightBounds(workCtx, workCanvas.width, workCanvas.height);

  // Canvas recortado exactamente al personaje
  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = bounds.width;
  croppedCanvas.height = bounds.height;
  const croppedCtx = croppedCanvas.getContext("2d");
  croppedCtx.drawImage(
    workCanvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height
  );

  const borderPx = Math.max(6, Math.round(bounds.height * stickerBorderRatio));
  const cutLinePx = showCutLine ? Math.max(2, Math.round(borderPx * 0.16)) : 0;
  const totalPad = borderPx + cutLinePx + 2;

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = bounds.width + totalPad * 2;
  finalCanvas.height = bounds.height + totalPad * 2;
  const finalCtx = finalCanvas.getContext("2d");

  if (showCutLine && cutLinePx > 0) {
    const cutSilhouette = createSilhouetteCanvas(croppedCanvas, "#b6bcc6");
    drawDilatedSilhouette(
      finalCtx,
      cutSilhouette,
      totalPad,
      totalPad,
      borderPx + cutLinePx,
      32
    );
  }

  if (borderPx > 0) {
    const whiteSilhouette = createSilhouetteCanvas(croppedCanvas, "#ffffff");
    drawDilatedSilhouette(finalCtx, whiteSilhouette, totalPad, totalPad, borderPx, 32);
  }

  // Dibujamos el personaje nítido encima del borde blanco
  finalCtx.drawImage(croppedCanvas, totalPad, totalPad);

  // Versión espejada horizontalmente para pegar frente y dorso (doble faz)
  const mirrorCanvas = document.createElement("canvas");
  mirrorCanvas.width = finalCanvas.width;
  mirrorCanvas.height = finalCanvas.height;
  const mirrorCtx = mirrorCanvas.getContext("2d");
  mirrorCtx.translate(mirrorCanvas.width, 0);
  mirrorCtx.scale(-1, 1);
  mirrorCtx.drawImage(finalCanvas, 0, 0);

  return {
    dataUrl: finalCanvas.toDataURL("image/png"),
    mirroredDataUrl: mirrorCanvas.toDataURL("image/png"),
    width: finalCanvas.width,
    height: finalCanvas.height,
    aspectRatio: finalCanvas.width / finalCanvas.height,
  };
}
