import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import { buildCharacterPrompt, getMotifById, MOTIFS } from "../src/motifs.js";

dotenv.config();

function getOpenAIApiKey() {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    dotenv.config({ override: true });
  }
  return (process.env.OPENAI_API_KEY || "").trim();
}

const app = express();
const PORT = Number(process.env.PORT || process.env.API_PORT || 3078);
const OPENAI_MODEL = "gpt-image-2.6-flare";
const OPENAI_QUALITY = "medium";
const MOTIFS_DIR = path.resolve("public/motifs");
const DIST_DIR = path.resolve("dist");

app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: false, limit: "50mb" }));

// Servimos siempre public/motifs en /motifs (también en producción)
app.use("/motifs", express.static(MOTIFS_DIR));

function loadBaseMotifTemplate(motifId) {
  for (const [ext, mime] of [
    [".png", "image/png"],
    [".jpg", "image/jpeg"],
  ]) {
    const filePath = path.join(MOTIFS_DIR, `${motifId}${ext}`);
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      return {
        buffer,
        base64: buffer.toString("base64"),
        mimeType: mime,
        filename: `${motifId}${ext}`,
      };
    }
  }
  return null;
}

function getTemplateUrlsMap() {
  const map = {};
  if (!fs.existsSync(MOTIFS_DIR)) return map;
  for (const motif of MOTIFS) {
    for (const ext of [".png", ".jpg"]) {
      const filePath = path.join(MOTIFS_DIR, `${motif.id}${ext}`);
      if (fs.existsSync(filePath)) {
        map[motif.id] = `/motifs/${motif.id}${ext}`;
        break;
      }
    }
  }
  return map;
}

function buildBaseTemplatePrompt(motif) {
  const headSlotDesc = motif.isPet
    ? "In the head area directly under the Christmas hat, leave a clean, smooth, blank light-cream oval face cutout placeholder with NO eyes, NO nose, NO mouth, and NO facial features (like a clean face-in-hole photo template for a pet)."
    : "In the head area directly under the Christmas hat, leave a clean, smooth, blank warm-peach oval face cutout placeholder with NO eyes, NO eyebrows, NO nose, NO mouth, and NO facial features (like a clean face-in-hole photo template where a real face will be placed later).";

  return [
    "Create a single standalone 3:4 vertical Christmas cupcake topper character body template illustration.",
    `Character body & pose: Cute chibi/caricature proportions (slightly oversized head area, roughly 40% of total height, on a playful small cartoon body), ${motif.bodyPrompt}.`,
    headSlotDesc,
    "Art style: Warm, vibrant, glossy storybook Christmas illustration with crisp clean edges and rich festive colors (matching a cohesive set of Christmas toppers).",
    "Framing: Full body completely visible from the top of the hat to the tips of the shoes/paws, centered with generous clean margin around all sides so nothing is cropped.",
    "Background: Isolated cleanly on a completely flat, solid, pure white background (#FFFFFF) with NO ground shadow, NO cupcake, NO wooden stick, NO text, and NO floating detached particles.",
  ].join(" ");
}

function formatOpenAIError(err) {
  const raw = err?.error?.message || err?.message || String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("incorrect api key") || lower.includes("invalid_api_key") || lower.includes("401")) {
    return "La clave OPENAI_API_KEY configurada en el servidor no es válida.";
  }
  if (lower.includes("insufficient_quota") || lower.includes("billing") || lower.includes("exceeded your current quota")) {
    return "No queda saldo suficiente en la cuenta de OpenAI.";
  }
  if (lower.includes("safety") || lower.includes("moderation")) {
    return "La foto fue rechazada por los filtros de seguridad. Probá con otra foto clara de frente.";
  }
  return `No se pudo generar el personaje: ${raw}`;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    ready: Boolean(getOpenAIApiKey()),
    model: OPENAI_MODEL,
    templateUrls: getTemplateUrlsMap(),
  });
});

app.post("/api/generate-character", async (req, res) => {
  try {
    const apiKey = getOpenAIApiKey();
    if (!apiKey) {
      return res.status(500).json({
        error: "Falta configurar OPENAI_API_KEY en el archivo .env (o en las variables de entorno de EasyPanel).",
      });
    }

    const {
      imageBase64,
      mimeType = "image/jpeg",
      motifId = "elf-candy-cane",
      extraNotes = "",
    } = req.body ?? {};

    if (!imageBase64) {
      return res.status(400).json({ error: "No se recibió ninguna imagen de cara." });
    }

    const motif = getMotifById(motifId);
    const baseTemplate = loadBaseMotifTemplate(motif.id);
    const prompt = buildCharacterPrompt(motif, extraNotes, true, Boolean(baseTemplate));

    const faceBuffer = Buffer.from(imageBase64, "base64");
    const ext = mimeType.includes("png") ? "png" : "jpg";
    const form = new FormData();
    form.append("model", OPENAI_MODEL);
    form.append("prompt", prompt);
    form.append("size", "1024x1536");
    form.append("background", "transparent");
    form.append("output_format", "png");
    form.append("quality", OPENAI_QUALITY);

    if (baseTemplate) {
      form.append(
        "image[]",
        new Blob([baseTemplate.buffer], { type: baseTemplate.mimeType }),
        baseTemplate.filename
      );
    }
    form.append("image[]", new Blob([faceBuffer], { type: mimeType }), `face.${ext}`);

    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data?.error?.message || `HTTP ${response.status}`);
      err.error = data?.error;
      throw err;
    }

    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error("OpenAI no devolvió imagen en esta respuesta.");
    }

    return res.json({
      imageBase64: b64,
      mimeType: "image/png",
      isNativeTransparent: true,
      model: OPENAI_MODEL,
      motifId: motif.id,
    });
  } catch (err) {
    console.error("[/api/generate-character] Error:", err);
    return res.status(500).json({
      error: formatOpenAIError(err),
    });
  }
});

app.post("/api/generate-base-template", async (req, res) => {
  try {
    const apiKey = getOpenAIApiKey();
    if (!apiKey) {
      return res.status(500).json({
        error: "Falta configurar OPENAI_API_KEY en el archivo .env (o en EasyPanel).",
      });
    }

    const motif = getMotifById(req.body?.motifId);
    fs.mkdirSync(MOTIFS_DIR, { recursive: true });
    const prompt = buildBaseTemplatePrompt(motif);

    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        prompt,
        size: "1024x1536",
        background: "opaque",
        output_format: "png",
        quality: OPENAI_QUALITY,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(data?.error?.message || `HTTP ${response.status}`);
      err.error = data?.error;
      throw err;
    }

    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error("OpenAI no devolvió imagen.");
    }

    const outPath = path.join(MOTIFS_DIR, `${motif.id}.png`);
    fs.writeFileSync(outPath, Buffer.from(b64, "base64"));

    return res.json({
      ok: true,
      motifId: motif.id,
      templateUrl: `/motifs/${motif.id}.png?v=${Date.now()}`,
    });
  } catch (err) {
    console.error("[/api/generate-base-template] Error:", err);
    return res.status(500).json({
      error: formatOpenAIError(err),
    });
  }
});

// Endpoint para descarga nativa confiable de PDF en iOS Safari / PWA
// Evita rutas blob: y el error WebKitBlobResource 1 entregando cabeceras HTTP reales
app.post("/api/download-pdf", (req, res) => {
  try {
    const rawBase64 = String(req.body?.pdfBase64 || "").trim();
    if (!rawBase64) {
      return res.status(400).send("Faltan datos del PDF.");
    }
    const cleanName =
      String(req.body?.filename || "toppers-navidenos-A4.pdf")
        .replace(/[^a-zA-Z0-9._-]/g, "_")
        .replace(/\.pdf$/i, "") + ".pdf";

    const pdfBuffer = Buffer.from(rawBase64, "base64");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${cleanName}"`);
    res.setHeader("Content-Length", String(pdfBuffer.length));
    res.setHeader("Cache-Control", "no-store");
    return res.send(pdfBuffer);
  } catch (err) {
    console.error("[/api/download-pdf] Error:", err);
    return res.status(500).send("No se pudo preparar la descarga del PDF.");
  }
});

// En producción (EasyPanel / Docker), Express sirve el frontend compilado en dist/
if (fs.existsSync(path.join(DIST_DIR, "index.html"))) {
  app.use(express.static(DIST_DIR));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/motifs/")) {
      return next();
    }
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[SERVER] Toppers Navideños escuchando en http://0.0.0.0:${PORT} (modelo fijo: ${OPENAI_MODEL})`);
});
