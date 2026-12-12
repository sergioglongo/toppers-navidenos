export const SIGN_STYLES = [
  {
    id: "ribbon-red",
    name: "Cinta roja clásica",
    emoji: "🎀",
    shortDesc: "Cinta navideña roja con marco dorado y muérdago",
  },
  {
    id: "pill-candy",
    name: "Bastón de caramelo",
    emoji: "🍭",
    shortDesc: "Marco rayado rojo y blanco con fondo crema",
  },
  {
    id: "ornament-gold",
    name: "Medallón verde y oro",
    emoji: "🎄",
    shortDesc: "Cartel festivo verde pino con estrellitas doradas",
  },
  {
    id: "snow-cloud",
    name: "Nube invernal",
    emoji: "❄️",
    shortDesc: "Cartel celeste suave con copitos de nieve",
  },
  {
    id: "gift-tag",
    name: "Etiqueta de regalo",
    emoji: "🎁",
    shortDesc: "Etiqueta navideña con moño rojo y bordes dorados",
  },
  {
    id: "holly-plaque",
    name: "Placa con muérdago",
    emoji: "🌿",
    shortDesc: "Placa festiva roja profunda con hojitas y frutos",
  },
];

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawHollyCluster(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Hoja izquierda
  ctx.fillStyle = "#15803d";
  ctx.beginPath();
  ctx.ellipse(-18, -4, 20, 10, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hoja derecha
  ctx.fillStyle = "#16a34a";
  ctx.beginPath();
  ctx.ellipse(18, -4, 20, 10, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Frutos rojos
  for (const [bx, by] of [
    [-7, 4],
    [7, 4],
    [0, -3],
  ]) {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.arc(bx - 2, by - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSignBase(ctx, styleId, w, h) {
  const padX = 56;
  const padY = 56;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  switch (styleId) {
    case "ribbon-red": {
      // Puntas de cinta a los costados
      ctx.fillStyle = "#991b1b";
      // Izquierda
      ctx.beginPath();
      ctx.moveTo(padX + 20, padY + 28);
      ctx.lineTo(padX - 40, padY + 28);
      ctx.lineTo(padX - 16, h / 2);
      ctx.lineTo(padX - 40, h - padY - 28);
      ctx.lineTo(padX + 20, h - padY - 28);
      ctx.closePath();
      ctx.fill();
      // Derecha
      ctx.beginPath();
      ctx.moveTo(w - padX - 20, padY + 28);
      ctx.lineTo(w - padX + 40, padY + 28);
      ctx.lineTo(w - padX + 16, h / 2);
      ctx.lineTo(w - padX + 40, h - padY - 28);
      ctx.lineTo(w - padX - 20, h - padY - 28);
      ctx.closePath();
      ctx.fill();

      // Cuerpo principal rojo
      const grad = ctx.createLinearGradient(0, padY, 0, h - padY);
      grad.addColorStop(0, "#dc2626");
      grad.addColorStop(1, "#b91c1c");
      drawRoundedRectPath(ctx, padX, padY, innerW, innerH, 32);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#fbbf24";
      ctx.stroke();

      // Borde interior punteado dorado
      drawRoundedRectPath(ctx, padX + 16, padY + 16, innerW - 32, innerH - 32, 20);
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#fde68a";
      ctx.stroke();
      ctx.setLineDash([]);

      drawHollyCluster(ctx, padX + 26, padY + 12, 1.15);
      return { textColor: "#ffffff", strokeColor: "#7f1d1d" };
    }

    case "pill-candy": {
      // Fondo rayado rojo y blanco en el borde
      drawRoundedRectPath(ctx, padX, padY, innerW, innerH, innerH / 2);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(padX, padY, innerW, innerH);
      ctx.fillStyle = "#dc2626";
      for (let x = -innerH; x < w + innerH; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, padY);
        ctx.lineTo(x + 24, padY);
        ctx.lineTo(x + 24 - innerH * 0.65, h - padY);
        ctx.lineTo(x - innerH * 0.65, h - padY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      drawRoundedRectPath(ctx, padX, padY, innerW, innerH, innerH / 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#991b1b";
      ctx.stroke();

      // Interior crema
      drawRoundedRectPath(ctx, padX + 22, padY + 22, innerW - 44, innerH - 44, (innerH - 44) / 2);
      ctx.fillStyle = "#fffbeb";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#15803d";
      ctx.stroke();

      drawHollyCluster(ctx, w - padX - 46, padY + 18, 1.05);
      return { textColor: "#991b1b", strokeColor: "#ffffff" };
    }

    case "ornament-gold": {
      // Tapita dorada superior
      drawRoundedRectPath(ctx, w / 2 - 42, padY - 34, 84, 38, 12);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#b45309";
      ctx.stroke();

      // Óvalo verde pino
      const grad = ctx.createRadialGradient(w / 2, h / 2 - 30, 30, w / 2, h / 2, innerW * 0.55);
      grad.addColorStop(0, "#16a34a");
      grad.addColorStop(1, "#14532d");
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2 + 8, innerW / 2, innerH / 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#fbbf24";
      ctx.stroke();

      drawStar(ctx, padX + 76, h / 2 + 8, 18, 8, "#fde047");
      drawStar(ctx, w - padX - 76, h / 2 + 8, 18, 8, "#fde047");
      return { textColor: "#fffbeb", strokeColor: "#14532d" };
    }

    case "snow-cloud": {
      // Forma de nube suave navideña
      ctx.fillStyle = "#e0f2fe";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 10;

      ctx.beginPath();
      ctx.roundRect(padX + 10, padY + 12, innerW - 20, innerH - 24, 72);
      ctx.fill();
      ctx.stroke();

      // Brillo blanco interior
      drawRoundedRectPath(ctx, padX + 26, padY + 28, innerW - 52, innerH - 56, 58);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();

      // Copitos decorativos
      for (const [sx, sy, r] of [
        [padX + 64, padY + 64, 14],
        [w - padX - 64, h - padY - 64, 14],
        [w - padX - 74, padY + 62, 10],
        [padX + 74, h - padY - 62, 10],
      ]) {
        drawStar(ctx, sx, sy, r, r * 0.45, "#38bdf8");
      }

      return { textColor: "#0c4a6e", strokeColor: "#ffffff" };
    }

    case "gift-tag": {
      // Forma de etiqueta con esquina superior inclinada
      ctx.beginPath();
      ctx.moveTo(padX + 60, padY);
      ctx.lineTo(w - padX - 60, padY);
      ctx.lineTo(w - padX, padY + 52);
      ctx.lineTo(w - padX, h - padY - 26);
      ctx.quadraticCurveTo(w - padX, h - padY, w - padX - 26, h - padY);
      ctx.lineTo(padX + 26, h - padY);
      ctx.quadraticCurveTo(padX, h - padY, padX, h - padY - 26);
      ctx.lineTo(padX, padY + 52);
      ctx.closePath();

      ctx.fillStyle = "#fef3c7";
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#15803d";
      ctx.stroke();

      // Moño rojo arriba
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.ellipse(w / 2 - 28, padY + 4, 28, 16, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w / 2 + 28, padY + 4, 28, 16, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w / 2, padY + 4, 13, 0, Math.PI * 2);
      ctx.fillStyle = "#991b1b";
      ctx.fill();

      return { textColor: "#14532d", strokeColor: "#fffbeb" };
    }

    case "holly-plaque":
    default: {
      const grad = ctx.createLinearGradient(0, padY, 0, h - padY);
      grad.addColorStop(0, "#991b1b");
      grad.addColorStop(1, "#7f1d1d");
      drawRoundedRectPath(ctx, padX, padY, innerW, innerH, 42);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#f59e0b";
      ctx.stroke();

      drawRoundedRectPath(ctx, padX + 18, padY + 18, innerW - 36, innerH - 36, 28);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fde68a";
      ctx.stroke();

      drawHollyCluster(ctx, padX + 36, padY + 22, 1.15);
      drawHollyCluster(ctx, w - padX - 36, h - padY - 14, 1.15);
      return { textColor: "#fffbeb", strokeColor: "#450a0a" };
    }
  }
}

function wrapSignText(text) {
  const clean = String(text || "¡Feliz Navidad!").trim() || "¡Feliz Navidad!";
  if (clean.includes("\n")) {
    return clean
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 2);
  }
  const words = clean.split(/\s+/);
  if (clean.length <= 15 || words.length <= 1) {
    return [clean];
  }
  // Dividimos equilibradamente en 2 líneas
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function drawSignText(ctx, text, w, h, { textColor, strokeColor }) {
  const lines = wrapSignText(text);
  const maxTextWidth = w - 210;
  let fontSize = lines.length === 1 ? 78 : 62;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  while (fontSize > 28) {
    ctx.font = `700 ${fontSize}px "Fredoka", "Nunito", sans-serif`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxTextWidth) break;
    fontSize -= 3;
  }

  const lineHeight = fontSize * 1.16;
  const startY = h / 2 - ((lines.length - 1) * lineHeight) / 2 + 4;

  lines.forEach((line, i) => {
    const y = startY + i * lineHeight;
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.12));
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(line, w / 2, y);
    ctx.fillStyle = textColor;
    ctx.fillText(line, w / 2, y);
  });
}

function applyStickerBorder(sourceCanvas, showCutLine) {
  const borderPx = 22;
  const cutLinePx = showCutLine ? 4 : 0;
  const pad = borderPx + cutLinePx + 4;

  const silCanvas = (color) => {
    const c = document.createElement("canvas");
    c.width = sourceCanvas.width;
    c.height = sourceCanvas.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    return c;
  };

  const dilate = (ctx, sil, radius, steps = 28) => {
    const rings = [radius * 0.5, radius];
    for (const r of rings) {
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        ctx.drawImage(sil, pad + Math.cos(a) * r, pad + Math.sin(a) * r);
      }
    }
  };

  const out = document.createElement("canvas");
  out.width = sourceCanvas.width + pad * 2;
  out.height = sourceCanvas.height + pad * 2;
  const ctx = out.getContext("2d");

  if (showCutLine) {
    dilate(ctx, silCanvas("#b6bcc6"), borderPx + cutLinePx);
  }
  dilate(ctx, silCanvas("#ffffff"), borderPx);
  ctx.drawImage(sourceCanvas, pad, pad);

  return out;
}

/**
 * Renderiza un cartelito navideño en alta resolución (frente + dorso espejado con texto legible).
 */
export function renderSignSticker({
  text = "¡Feliz Navidad!",
  styleId = "ribbon-red",
  showCutLine = true,
} = {}) {
  const baseW = 860;
  const baseH = 400;

  // 1. Frente (normal)
  const frontRaw = document.createElement("canvas");
  frontRaw.width = baseW;
  frontRaw.height = baseH;
  const frontCtx = frontRaw.getContext("2d");
  const colors = drawSignBase(frontCtx, styleId, baseW, baseH);
  drawSignText(frontCtx, text, baseW, baseH, colors);
  const frontFinal = applyStickerBorder(frontRaw, showCutLine);

  // 2. Dorso espejado (base y decoraciones espejadas para que calce 100% atrás,
  //    pero texto dibujado AL DERECHO para que se lea perfecto de ambos lados!)
  const backRaw = document.createElement("canvas");
  backRaw.width = baseW;
  backRaw.height = baseH;
  const backCtx = backRaw.getContext("2d");
  backCtx.save();
  backCtx.translate(baseW, 0);
  backCtx.scale(-1, 1);
  drawSignBase(backCtx, styleId, baseW, baseH);
  backCtx.restore();
  drawSignText(backCtx, text, baseW, baseH, colors);
  const backFinal = applyStickerBorder(backRaw, showCutLine);

  return {
    dataUrl: frontFinal.toDataURL("image/png"),
    mirroredDataUrl: backFinal.toDataURL("image/png"),
    width: frontFinal.width,
    height: frontFinal.height,
    aspectRatio: frontFinal.width / frontFinal.height,
  };
}
