export const MODELS = [
  {
    id: "gpt-image-2.6-flare",
    provider: "openai",
    apiModel: "gpt-image-2.6-flare",
    quality: "medium",
    name: "OpenAI GPT Image 2.6 Flare",
    badge: "Rápido · Transparente",
    description: "Modelo actual rápido de OpenAI con fondo transparente nativo (PNG).",
    nativeTransparent: true,
  },
  {
    id: "gpt-image-2.6-sunburst",
    provider: "openai",
    apiModel: "gpt-image-2.6-sunburst",
    quality: "high",
    name: "OpenAI GPT Image 2.6 Sunburst",
    badge: "Máximo detalle · Transparente",
    description: "Máxima calidad y fidelidad facial de OpenAI con fondo transparente nativo.",
    nativeTransparent: true,
  },
  {
    id: "gpt-image-1.5",
    provider: "openai",
    apiModel: "gpt-image-1.5",
    quality: "medium",
    name: "OpenAI GPT Image 1.5",
    badge: "Estándar · Transparente",
    description: "Edición de imágenes con fondo transparente nativo (PNG).",
    nativeTransparent: true,
  },
  {
    id: "gpt-image-1-mini",
    provider: "openai",
    apiModel: "gpt-image-1-mini",
    quality: "medium",
    name: "OpenAI GPT Image 1 Mini",
    badge: "Más económico",
    description: "Versión liviana y económica de OpenAI con fondo transparente.",
    nativeTransparent: true,
  },
  {
    id: "gemini-nano-banana-2.1",
    provider: "gemini",
    apiModel: "gemini-nano-banana-2.1",
    name: "Gemini Nano Banana 2.1",
    badge: "Recomendado Gemini",
    description: "Excelente calidad y velocidad en Google AI Studio.",
    nativeTransparent: false,
  },
  {
    id: "gemini-nano-banana-3",
    provider: "gemini",
    apiModel: "gemini-nano-banana-3",
    name: "Gemini Nano Banana 3",
    badge: "2K · Transparente",
    description: "Calidad 2K + fondo transparente nativo en Google AI Studio.",
    nativeTransparent: true,
  },
  {
    id: "gemini-3.1-flash-lite-image",
    provider: "gemini",
    apiModel: "gemini-3.1-flash-lite-image",
    name: "Gemini Nano Banana 2 Lite",
    badge: "Ultra rápido",
    description: "Generación más rápida y económica en Google AI Studio.",
    nativeTransparent: false,
  },
];

export function getModelById(modelId) {
  return MODELS.find((m) => m.id === modelId) || MODELS[0];
}

export const MOTIFS = [
  {
    id: "elf-candy-cane",
    name: "Duende con bastón",
    emoji: "🍭",
    color: "#c81d25",
    shortDesc: "Sosteniendo un bastón de caramelo rojo y blanco",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell at the tip, cute green elf tunic with red scalloped collar and gold trim, red-and-white striped tights, curled green elf shoes, cheerfully holding a big red-and-white striped candy cane in one hand and waving with the other hand",
  },
  {
    id: "elf-gift-sack",
    name: "Duende con bolsa",
    emoji: "🎒",
    color: "#1b7a43",
    shortDesc: "Corriendo feliz con una bolsa roja de regalos",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell, playful green elf outfit with red belt and green-and-white striped leggings, mid-stride running happily while carrying a large stuffed red Christmas gift sack over the shoulder",
  },
  {
    id: "elf-jumping",
    name: "Duende saltando",
    emoji: "✨",
    color: "#d97706",
    shortDesc: "Saltando alegre con los brazos bien abiertos",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell, green elf tunic with a belt and gold buckle, green trousers and red-and-green curled elf boots, joyfully jumping in mid-air with arms stretched wide open",
  },
  {
    id: "elf-jingle-bell",
    name: "Duende con cascabel",
    emoji: "🔔",
    color: "#0f766e",
    shortDesc: "Bailando con cascabeles dorados navideños",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell, charming green elf dress/tunic with festive scalloped edges and red-and-white striped stockings, dancing playfully on one foot while holding up a shiny golden jingle bell",
  },
  {
    id: "elf-gift-box",
    name: "Duende con regalo",
    emoji: "🎁",
    color: "#b91c1c",
    shortDesc: "Sentado abrazando una caja de regalo (ideal bebés)",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell, adorable green and red elf romper with curled elf booties, sitting happily facing forward while hugging a beautifully wrapped cream-and-gold Christmas gift box tied with a big red ribbon bow",
  },
  {
    id: "elf-dog",
    name: "Perro duende",
    emoji: "🐶",
    color: "#92400e",
    shortDesc: "Cuerpo de perro sentado con gorro y suéter navideño",
    isPet: true,
    bodyPrompt:
      "a cute illustrated cartoon dog body sitting adorably facing forward with front paws together and a wagging tail, wearing a festive green and red Christmas elf hat with a golden jingle bell on its head, a cozy red-and-green knitted Christmas elf sweater, and tiny red-and-white striped socks on its paws",
  },
  {
    id: "mini-santa",
    name: "Papá Noel clásico",
    emoji: "🎅",
    color: "#dc2626",
    shortDesc: "Traje rojo clásico de Navidad saludando",
    isPet: false,
    bodyPrompt:
      "wearing a classic plush red Santa Claus hat with fluffy white trim and pom-pom, cozy red Santa suit with fluffy white fur trim, black belt with shiny gold buckle, black boots, standing in a cheerful waving pose holding a tiny wrapped present",
  },
  {
    id: "mrs-claus",
    name: "Mamá Noel con galletas",
    emoji: "🍪",
    color: "#be123c",
    shortDesc: "Vestido rojo con delantal y bandeja de galletas",
    isPet: false,
    bodyPrompt:
      "wearing a cute plush red Santa hat with white fur trim and a tiny holly sprig, festive red velvet Christmas dress with white fluffy cuffs, a crisp white ruffled apron, red shoes, warmly smiling while holding a small tray of freshly baked gingerbread cookies",
  },
  {
    id: "christmas-reindeer",
    name: "Reno navideño",
    emoji: "🦌",
    color: "#7c2d12",
    shortDesc: "Cuerpo tierno de reno con bufanda y astas",
    isPet: false,
    bodyPrompt:
      "wearing a cute festive headband with little brown reindeer antlers decorated with holly leaves and tiny red ornaments, a cozy brown cartoon reindeer onesie/body with a cream belly, tiny hooves, a bright red-and-green striped winter scarf, and happy playful pose",
  },
  {
    id: "snowman-scarf",
    name: "Muñeco de nieve",
    emoji: "⛄",
    color: "#0284c7",
    shortDesc: "Cuerpo de nieve con bufanda roja y galera",
    isPet: false,
    bodyPrompt:
      "wearing a charming black snowman top hat decorated with a red ribbon and holly berries, a cute plump cartoon snowman body made of snowy white spheres with three glossy coal buttons, a cozy red-and-white striped knitted scarf, and cheerful twig arms wearing tiny red mittens",
  },
  {
    id: "gingerbread-man",
    name: "Galleta de jengibre",
    emoji: "🥮",
    color: "#b45309",
    shortDesc: "Cuerpo de galleta con glaseado blanco y moño rojo",
    isPet: false,
    bodyPrompt:
      "wearing a tiny cute Santa hat tilted playfully, an adorable warm-brown cartoon gingerbread cookie body decorated with wavy white icing trim on the wrists and ankles, a bright red bow tie, and colorful gumdrop candy buttons on the chest, standing happily with open arms",
  },
  {
    id: "christmas-angel",
    name: "Ángel navideño",
    emoji: "👼",
    color: "#ca8a04",
    shortDesc: "Túnica blanca con alitas, aureola y estrella dorada",
    isPet: false,
    bodyPrompt:
      "wearing a glowing golden angel halo floating above the head, a sweet flowing white and gold Christmas angel robe with golden star trim, soft fluffy white feathered wings on the back, holding a shimmering golden Christmas star in both hands",
  },
  {
    id: "elf-hot-cocoa",
    name: "Duende con chocolate",
    emoji: "☕",
    color: "#15803d",
    shortDesc: "Duende tierno sosteniendo una taza de chocolate caliente",
    isPet: false,
    bodyPrompt:
      "wearing a festive green and red Christmas elf hat with a golden jingle bell, cozy green and red striped elf sweater with fluffy collar, cute elf pants and curled red-and-green elf slippers, warmly holding a steaming red Christmas mug of hot chocolate topped with marshmallows and a tiny candy cane",
  },
  {
    id: "christmas-tree",
    name: "Arbolito de Navidad",
    emoji: "🎄",
    color: "#15803d",
    shortDesc: "Disfraz de pino decorado con bolitas y estrella",
    isPet: false,
    bodyPrompt:
      "wearing a whimsical green Christmas tree hat topped with a bright golden star, dressed in an adorable puffy layered green pine-tree costume decorated with colorful shiny red, gold, and blue Christmas baubles and golden tinsel garland, with cute striped stockings and red shoes peeking underneath",
  },
  {
    id: "polar-bear",
    name: "Osito polar navideño",
    emoji: "🐻‍❄️",
    color: "#2563eb",
    shortDesc: "Osito polar con suéter navideño y chocolate caliente",
    isPet: false,
    bodyPrompt:
      "wearing a cozy red Santa hat with white fluffy trim and cute round white polar bear ears peeking out, a chubby fluffy white cartoon polar bear body wearing a festive Nordic blue-and-red knitted Christmas sweater, happily holding a steaming red mug of hot cocoa with marshmallows",
  },
];

export function getMotifById(motifId) {
  return MOTIFS.find((m) => m.id === motifId) || MOTIFS[0];
}

export function getMotifTemplateUrl(motifId) {
  return `/motifs/${motifId}.jpg`;
}

export function buildCharacterPrompt(
  motif,
  extraNotes = "",
  transparentBg = false,
  hasBaseTemplate = false
) {
  const customLine = extraNotes?.trim()
    ? `Additional user request: ${extraNotes.trim()}.`
    : "";

  const bgInstruction = transparentBg
    ? "Render the final character isolated on a 100% transparent background with crisp clean edges, no ground shadow, no cupcake, no stick, and no floating sparkles detached from the character."
    : "Render the final character centered and isolated on a completely flat, solid, pure white background (#FFFFFF) with crisp clean edges, no ground shadow, no gray vignette, no cupcake, no wooden stick, and no floating detached particles.";

  if (hasBaseTemplate) {
    const faceRule = motif.isPet
      ? "Take the EXACT real recognizable pet face, fur colors, markings, ears, and happy expression from the SECOND image and place it seamlessly into the blank oval face cutout of the FIRST image."
      : "Take the EXACT real recognizable face, facial features, skin tone, smile/expression, and hairstyle of the person from the SECOND image (keeping the face photorealistic-to-lightly-harmonized, NOT replacing it with a generic cartoon face) and place it naturally and seamlessly into the blank oval face cutout under the hat of the FIRST image.";

    return [
      "Create a personalized Christmas cupcake topper character by combining the two reference images.",
      "The FIRST image is the exact fixed Christmas character body template. Keep its EXACT body, pose, outfit, hat, props, proportions, and glossy storybook illustration style unchanged.",
      faceRule,
      "Seamlessly blend the hair, ears/cheeks, lighting, and color warmth where the face meets the hat and collar so the character looks completely unified and natural.",
      "Keep the full character completely visible from top of hat to tips of shoes/paws, centered with clean margin around all sides.",
      bgInstruction,
      customLine,
    ]
      .filter(Boolean)
      .join(" ");
  }

  const subjectInstruction = motif.isPet
    ? "Keep the EXACT real face, expression, and recognizable features from the uploaded reference photo (whether it is a dog/pet or a person), seamlessly integrating the head onto the illustrated festive dog body."
    : "Keep the EXACT real recognizable face, facial features, skin tone, smile/expression, and hairstyle of the person from the uploaded reference photo (photorealistic-to-lightly-blended face, NOT a generic cartoon face), naturally and seamlessly fitted under the Christmas hat onto a cute illustrated cartoon body.";

  return [
    "Create a charming personalized Christmas cupcake topper character illustration (sticker-ready full-body cutout).",
    subjectInstruction,
    `Character design & pose: Cute chibi/caricature proportions (slightly oversized head, roughly 40% of total height, on a playful small cartoon body), ${motif.bodyPrompt}.`,
    "Art style: Warm, vibrant, glossy storybook Christmas illustration for the outfit and body, matching the lighting and warmth of the face so the head and body look cohesively unified.",
    "Framing: Full body completely visible from the top of the hat to the tips of the shoes/paws, centered with generous clean margin around all sides so nothing is cropped.",
    bgInstruction,
    customLine,
  ]
    .filter(Boolean)
    .join(" ");
}
