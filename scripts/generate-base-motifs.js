import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { MOTIFS } from "../src/motifs.js";

const OUT_DIR = path.resolve("public/motifs");
fs.mkdirSync(OUT_DIR, { recursive: true });

function buildBaseTemplatePrompt(motif) {
  const headSlotDesc = motif.isPet
    ? "In the head area directly under the Christmas hat, leave a clean, smooth, blank light-cream oval face cutout placeholder with NO eyes, NO nose, NO mouth, and NO facial features (like a clean face-in-hole photo template for a pet)."
    : "In the head area directly under the Christmas hat, leave a clean, smooth, blank warm-peach oval face cutout placeholder with NO eyes, NO nose, NO mouth, and NO facial features (like a clean face-in-hole photo template where a real face will be placed later).";

  return [
    "Create a single standalone Christmas cupcake topper character body template illustration.",
    `Character body & pose: Cute chibi/caricature proportions (slightly oversized head area, roughly 40% of total height, on a playful small cartoon body), ${motif.bodyPrompt}.`,
    headSlotDesc,
    "Art style: Warm, vibrant, glossy storybook Christmas illustration with crisp clean edges and rich festive colors (consistent across a matching set of Christmas toppers).",
    "Framing: Full body completely visible from the top of the hat to the tips of the shoes/paws, centered with generous clean margin around all sides so nothing is cropped.",
    "Background: Isolated cleanly on a completely flat, solid, pure white background (#FFFFFF) with NO ground shadow, NO cupcake, NO wooden stick, NO text, and NO floating detached particles.",
  ].join(" ");
}

async function generateWithOpenAI(prompt, apiKey) {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-flare",
      prompt: prompt.replace(
        "completely flat, solid, pure white background (#FFFFFF)",
        "100% transparent background"
      ),
      size: "1024x1536",
      background: "transparent",
      output_format: "png",
      quality: "medium",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `OpenAI HTTP ${res.status}`);
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("OpenAI no devolvió imagen.");
  return Buffer.from(b64, "base64");
}

async function generateWithGemini(prompt, apiKey) {
  const model = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
  const isNB3 = model === "gemini-nano-banana-3";
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta", timeout: 180_000 },
  });

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    response_modalities: ["image"],
    ...(isNB3
      ? {
          generation_config: { thinking_level: "medium" },
          response_format: {
            type: "image",
            background: "transparent",
            mime_type: "image/png",
            aspect_ratio: "3:4",
            image_size: "1K",
          },
        }
      : {
          response_format: {
            type: "image",
            aspect_ratio: "3:4",
            image_size: "1K",
          },
        }),
  });

  const b64 = interaction?.output_image?.data;
  if (!b64) throw new Error("Gemini no devolvió imagen.");
  return Buffer.from(b64, "base64");
}

async function main() {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!openaiKey && !geminiKey) {
    console.error("Error: No se encontró OPENAI_API_KEY ni GEMINI_API_KEY en .env");
    process.exit(1);
  }

  const provider = openaiKey ? "openai" : "gemini";
  console.log(`Usando proveedor: ${provider} para generar hasta ${MOTIFS.length} motivos base...`);

  const onlyFirst = process.argv.includes("--test-one");
  const targets = onlyFirst ? MOTIFS.slice(0, 1) : MOTIFS;

  for (const motif of targets) {
    const outPng = path.join(OUT_DIR, `${motif.id}.png`);
    const outJpg = path.join(OUT_DIR, `${motif.id}.jpg`);
    if ((fs.existsSync(outPng) || fs.existsSync(outJpg)) && !process.argv.includes("--force")) {
      console.log(`[SKIP] ${motif.id} ya tiene plantilla base.`);
      continue;
    }

    console.log(`[GEN] Generando ${motif.id} (${motif.name})...`);
    const prompt = buildBaseTemplatePrompt(motif);
    const buffer =
      provider === "openai"
        ? await generateWithOpenAI(prompt, openaiKey)
        : await generateWithGemini(prompt, geminiKey);

    fs.writeFileSync(outPng, buffer);
    console.log(`[OK] Guardado ${outPng} (${Math.round(buffer.length / 1024)} KB)`);
  }

  console.log("¡Proceso finalizado!");
}

main().catch((err) => {
  console.error("Fallo al generar motivos base:", err?.error?.message || err?.message || err);
  process.exit(1);
});
