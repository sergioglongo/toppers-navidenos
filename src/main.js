import { getMotifById, MOTIFS } from "./motifs.js";
import { getMotifPreviewSvg } from "./motifPreviews.js";
import { prepareUploadedFace, processCharacterSticker } from "./imageProcessor.js";
import { renderSignSticker, SIGN_STYLES } from "./signRenderer.js";
import {
  packItemsIntoA4Pages,
  renderPagePreviewToCanvas,
  exportPagesToPdf,
} from "./a4Layout.js";

const state = {
  serverReady: true,
  templateUrls: {},
  generatingTemplateIds: new Set(),
  characters: [],
  signs: [],
  targetHeightCm: 7.0,
  marginMm: 10,
  gapMm: 5,
  showCutLine: true,
  includeMirror: false,
  a4Pages: [],
  isGeneratingBatch: false,
};

// Referencias DOM
const dom = {
  statusPill: document.getElementById("server-status-pill"),
  statusText: document.getElementById("server-status-text"),
  dropzone: document.getElementById("dropzone"),
  fileInput: document.getElementById("file-input"),
  pickFilesBtn: document.getElementById("pick-files-btn"),
  motifsLegend: document.getElementById("motifs-legend"),
  charactersHeading: document.getElementById("characters-heading"),
  charactersList: document.getElementById("characters-list"),
  generateAllBtn: document.getElementById("generate-all-btn"),
  clearAllBtn: document.getElementById("clear-all-btn"),
  heightRange: document.getElementById("height-range"),
  heightValueLabel: document.getElementById("height-value-label"),
  marginInput: document.getElementById("margin-input"),
  gapInput: document.getElementById("gap-input"),
  cutlineToggle: document.getElementById("cutline-toggle"),
  mirrorToggle: document.getElementById("mirror-toggle"),
  exportPdfBtn: document.getElementById("export-pdf-btn"),
  sheetSummaryBadge: document.getElementById("sheet-summary-badge"),
  a4PreviewContainer: document.getElementById("a4-preview-container"),
  toastContainer: document.getElementById("toast-container"),
  motifModal: document.getElementById("motif-modal"),
  motifModalSubtitle: document.getElementById("motif-modal-subtitle"),
  motifModalGrid: document.getElementById("motif-modal-grid"),
  closeMotifModalBtn: document.getElementById("close-motif-modal-btn"),
  signLivePreview: document.getElementById("sign-live-preview"),
  signTextInput: document.getElementById("sign-text-input"),
  signStyleSelect: document.getElementById("sign-style-select"),
  signWidthInput: document.getElementById("sign-width-input"),
  addSignBtn: document.getElementById("add-sign-btn"),
  signsList: document.getElementById("signs-list"),
};

let activeModalCharId = null;

function showToast(message, type = "info") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  dom.toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3800);
}

function uid() {
  return `char_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function checkServerHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return;
    const data = await res.json();
    state.serverReady = Boolean(data.ready);
    state.templateUrls = data.templateUrls || {};

    if (state.serverReady) {
      dom.statusPill.classList.remove("warning");
      dom.statusText.textContent = "Listo para crear toppers";
    } else {
      dom.statusPill.classList.add("warning");
      dom.statusText.textContent = "Falta OPENAI_API_KEY en .env";
    }

    renderMotifsGallery();
    renderCharactersList();
  } catch {
    dom.statusPill.classList.add("warning");
    dom.statusText.textContent = "Sin conexión con el servidor";
  }
}

function renderMotifVisualHtml(motifId, altText) {
  const realUrl = state.templateUrls[motifId];
  const svgFallback = encodeURIComponent(getMotifPreviewSvg(motifId));
  if (!realUrl) {
    return `<img src="data:image/svg+xml;charset=utf-8,${svgFallback}" alt="${escapeHtml(altText)}" />`;
  }
  return `<img src="${realUrl}" alt="${escapeHtml(altText)}" loading="lazy" onerror="this.onerror=null;this.src='data:image/svg+xml;charset=utf-8,${svgFallback}'" />`;
}

async function generateBaseTemplate(motifId) {
  if (state.generatingTemplateIds.has(motifId)) return;
  if (!state.serverReady) {
    showToast("Agregá OPENAI_API_KEY en el archivo .env y reiniciá el servidor.", "error");
    return;
  }

  state.generatingTemplateIds.add(motifId);
  renderMotifsGallery();

  try {
    const res = await fetch("/api/generate-base-template", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ motifId }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "No se pudo generar la plantilla base.");
    }
    state.templateUrls[motifId] = data.templateUrl;
    const motif = getMotifById(motifId);
    showToast(`¡Plantilla base de "${motif.name}" guardada!`, "success");
  } catch (err) {
    showToast(err.message || "Error al generar plantilla base.", "error");
  } finally {
    state.generatingTemplateIds.delete(motifId);
    renderMotifsGallery();
    renderCharactersList();
  }
}

function renderMotifsGallery() {
  dom.motifsLegend.innerHTML = MOTIFS.map((m) => {
    const hasReal = Boolean(state.templateUrls[m.id]);
    const isBusy = state.generatingTemplateIds.has(m.id);
    return `
      <div class="motif-gallery-card" title="${escapeHtml(m.shortDesc)}">
        <div class="motif-gallery-img-wrap">
          ${renderMotifVisualHtml(m.id, m.name)}
        </div>
        <span class="motif-gallery-name">${m.emoji} ${escapeHtml(m.name)}</span>
        ${
          !hasReal
            ? `<button type="button" class="btn-gen-template" data-gen-template="${m.id}" ${isBusy ? "disabled" : ""}>${isBusy ? "⏳ Creando..." : "✨ Generar base"}</button>`
            : ""
        }
      </div>
    `;
  }).join("");

  dom.motifsLegend.querySelectorAll("[data-gen-template]").forEach((btn) => {
    btn.addEventListener("click", () => generateBaseTemplate(btn.dataset.genTemplate));
  });
}

function openMotifModal(charId) {
  const char = state.characters.find((c) => c.id === charId);
  if (!char) return;
  activeModalCharId = charId;
  dom.motifModalSubtitle.textContent = `Elegí el cuerpo navideño base para "${char.name}"`;

  dom.motifModalGrid.innerHTML = MOTIFS.map(
    (m) => `
      <button
        type="button"
        class="motif-option-card ${m.id === char.motifId ? "selected" : ""}"
        data-pick-motif="${m.id}"
      >
        <div class="motif-option-img-wrap">
          ${renderMotifVisualHtml(m.id, m.name)}
        </div>
        <span class="motif-option-title">${m.emoji} ${escapeHtml(m.name)}</span>
        <span class="motif-option-desc">${escapeHtml(m.shortDesc)}</span>
      </button>
    `
  ).join("");

  dom.motifModalGrid.querySelectorAll("[data-pick-motif]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetChar = state.characters.find((c) => c.id === activeModalCharId);
      if (targetChar) {
        targetChar.motifId = btn.dataset.pickMotif;
        renderCharactersList();
      }
      closeMotifModal();
    });
  });

  dom.motifModal.classList.remove("hidden");
}

function closeMotifModal() {
  activeModalCharId = null;
  dom.motifModal.classList.add("hidden");
}

async function handleFilesAdded(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  if (files.length === 0) return;

  for (const file of files) {
    try {
      const prepared = await prepareUploadedFace(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "").slice(0, 28);
      const autoMotif = MOTIFS[state.characters.length % MOTIFS.length];

      state.characters.push({
        id: uid(),
        name: cleanName || `Persona ${state.characters.length + 1}`,
        facePreviewUrl: prepared.previewUrl,
        faceBase64: prepared.base64,
        faceMimeType: prepared.mimeType,
        motifId: autoMotif.id,
        extraNotes: "",
        copies: 2,
        status: "idle",
        errorMessage: "",
        rawGeneratedDataUrl: null,
        isNativeTransparent: true,
        processedDataUrl: null,
        mirroredDataUrl: null,
        aspectRatio: 0.75,
      });
    } catch (err) {
      console.error(err);
      showToast(`No se pudo leer la imagen ${file.name}`, "error");
    }
  }

  renderCharactersList();
  await updateA4Preview();
}

async function generateCharacter(charId) {
  const char = state.characters.find((c) => c.id === charId);
  if (!char || char.status === "generating") return;

  if (!state.serverReady) {
    showToast("Falta configurar OPENAI_API_KEY en el servidor (.env).", "error");
    return;
  }

  char.status = "generating";
  char.errorMessage = "";
  renderCharactersList();

  try {
    const response = await fetch("/api/generate-character", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: char.faceBase64,
        mimeType: char.faceMimeType,
        motifId: char.motifId,
        extraNotes: char.extraNotes,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Error inesperado al generar el personaje.");
    }

    const rawDataUrl = `data:${data.mimeType};base64,${data.imageBase64}`;
    char.rawGeneratedDataUrl = rawDataUrl;
    char.isNativeTransparent = Boolean(data.isNativeTransparent);

    const processed = await processCharacterSticker(rawDataUrl, {
      isNativeTransparent: char.isNativeTransparent,
      showCutLine: state.showCutLine,
    });

    char.processedDataUrl = processed.dataUrl;
    char.mirroredDataUrl = processed.mirroredDataUrl;
    char.aspectRatio = processed.aspectRatio;
    char.status = "ready";
    showToast(`¡${char.name} quedó listo!`, "success");
  } catch (err) {
    char.status = "error";
    char.errorMessage = err.message || "Error al generar el personaje.";
    showToast(char.errorMessage, "error");
  }

  renderCharactersList();
  await updateA4Preview();
}

async function generateAllPending() {
  if (state.isGeneratingBatch) return;
  const pending = state.characters.filter(
    (c) => c.status === "idle" || c.status === "error"
  );
  if (pending.length === 0) return;

  state.isGeneratingBatch = true;
  renderCharactersList();

  for (const char of pending) {
    await generateCharacter(char.id);
  }

  state.isGeneratingBatch = false;
  renderCharactersList();
}

async function reprocessAllStickers() {
  const ready = state.characters.filter((c) => c.rawGeneratedDataUrl);
  for (const char of ready) {
    const processed = await processCharacterSticker(char.rawGeneratedDataUrl, {
      isNativeTransparent: char.isNativeTransparent,
      showCutLine: state.showCutLine,
    });
    char.processedDataUrl = processed.dataUrl;
    char.mirroredDataUrl = processed.mirroredDataUrl;
    char.aspectRatio = processed.aspectRatio;
  }
  for (const sign of state.signs) {
    const rendered = renderSignSticker({
      text: sign.text,
      styleId: sign.styleId,
      showCutLine: state.showCutLine,
    });
    sign.processedDataUrl = rendered.dataUrl;
    sign.mirroredDataUrl = rendered.mirroredDataUrl;
    sign.aspectRatio = rendered.aspectRatio;
  }
  updateSignBuilderPreview();
  renderSignsList();
  renderCharactersList();
  await updateA4Preview();
}

function initSignBuilderUI() {
  dom.signStyleSelect.innerHTML = SIGN_STYLES.map(
    (s) => `<option value="${s.id}">${s.emoji} ${s.name}</option>`
  ).join("");
  updateSignBuilderPreview();
}

function updateSignBuilderPreview() {
  const rendered = renderSignSticker({
    text: dom.signTextInput.value || "¡Feliz Navidad!",
    styleId: dom.signStyleSelect.value || SIGN_STYLES[0].id,
    showCutLine: state.showCutLine,
  });
  dom.signLivePreview.src = rendered.dataUrl;
}

async function addSignToSheet() {
  const text = (dom.signTextInput.value || "").trim() || "¡Feliz Navidad!";
  const styleId = dom.signStyleSelect.value || SIGN_STYLES[0].id;
  const widthCm = Math.max(4, Math.min(14, Number(dom.signWidthInput.value) || 6.5));
  const rendered = renderSignSticker({
    text,
    styleId,
    showCutLine: state.showCutLine,
  });

  state.signs.push({
    id: uid(),
    text,
    styleId,
    widthCm,
    copies: 2,
    processedDataUrl: rendered.dataUrl,
    mirroredDataUrl: rendered.mirroredDataUrl,
    aspectRatio: rendered.aspectRatio,
  });

  renderSignsList();
  await updateA4Preview();
  showToast(`Cartelito "${text}" agregado a la hoja A4`, "success");
}

function renderSignsList() {
  if (state.signs.length === 0) {
    dom.signsList.innerHTML = "";
    return;
  }

  dom.signsList.innerHTML = "";
  for (const sign of state.signs) {
    const style = SIGN_STYLES.find((s) => s.id === sign.styleId) || SIGN_STYLES[0];
    const row = document.createElement("div");
    row.className = "sign-item-card";
    row.innerHTML = `
      <img class="sign-item-thumb" src="${sign.processedDataUrl}" alt="${escapeHtml(sign.text)}" />
      <div class="sign-item-info">
        <strong>${escapeHtml(sign.text)}</strong>
        <small>${style.emoji} ${escapeHtml(style.name)}</small>
      </div>
      <div class="sign-item-controls">
        <div class="sign-mini-control">
          <span>Ancho</span>
          <div class="stepper">
            <button type="button" data-action="dec-width" title="Achicar 0.5 cm">−</button>
            <span class="stepper-wide">${sign.widthCm.toFixed(1)} cm</span>
            <button type="button" data-action="inc-width" title="Agrandar 0.5 cm">+</button>
          </div>
        </div>
        <div class="sign-mini-control">
          <span>Copias</span>
          <div class="stepper">
            <button type="button" data-action="dec" title="Menos copias">−</button>
            <span>${sign.copies}</span>
            <button type="button" data-action="inc" title="Más copias">+</button>
          </div>
        </div>
        <button type="button" class="btn btn-ghost" data-action="remove" title="Eliminar cartelito">🗑️</button>
      </div>
    `;

    row.querySelector('[data-action="dec-width"]').addEventListener("click", async () => {
      sign.widthCm = Math.max(3.5, Math.round((sign.widthCm - 0.5) * 10) / 10);
      renderSignsList();
      await updateA4Preview();
    });

    row.querySelector('[data-action="inc-width"]').addEventListener("click", async () => {
      sign.widthCm = Math.min(18, Math.round((sign.widthCm + 0.5) * 10) / 10);
      renderSignsList();
      await updateA4Preview();
    });

    row.querySelector('[data-action="dec"]').addEventListener("click", async () => {
      sign.copies = Math.max(1, sign.copies - 1);
      renderSignsList();
      await updateA4Preview();
    });

    row.querySelector('[data-action="inc"]').addEventListener("click", async () => {
      sign.copies = Math.min(30, sign.copies + 1);
      renderSignsList();
      await updateA4Preview();
    });

    row.querySelector('[data-action="remove"]').addEventListener("click", async () => {
      state.signs = state.signs.filter((s) => s.id !== sign.id);
      renderSignsList();
      await updateA4Preview();
    });

    dom.signsList.appendChild(row);
  }
}

function downloadSinglePng(char) {
  if (!char.processedDataUrl) return;
  const a = document.createElement("a");
  a.href = char.processedDataUrl;
  a.download = `${char.name.replace(/\s+/g, "-").toLowerCase()}-topper.png`;
  a.click();
}

function renderCharactersList() {
  dom.charactersHeading.textContent = `Personajes cargados (${state.characters.length})`;

  const pendingCount = state.characters.filter(
    (c) => c.status === "idle" || c.status === "error"
  ).length;

  dom.generateAllBtn.disabled = pendingCount === 0 || state.isGeneratingBatch;
  dom.generateAllBtn.textContent = state.isGeneratingBatch
    ? "⏳ Generando..."
    : `✨ Generar pendientes (${pendingCount})`;
  dom.clearAllBtn.disabled = state.characters.length === 0 || state.isGeneratingBatch;

  if (state.characters.length === 0) {
    dom.charactersList.innerHTML = `
      <div class="empty-state">
        <p>Todavía no cargaste ninguna foto.</p>
        <p class="empty-sub">Subí las caritas de tu familia, chicos o mascotas arriba para empezar.</p>
      </div>
    `;
    return;
  }

  dom.charactersList.innerHTML = "";

  for (const char of state.characters) {
    const card = document.createElement("article");
    card.className = "character-card";
    const selectedMotif = getMotifById(char.motifId);

    const motifOptions = MOTIFS.map(
      (m) =>
        `<option value="${m.id}" ${m.id === char.motifId ? "selected" : ""}>${m.emoji} ${m.name}</option>`
    ).join("");

    let resultInner = `
      <div class="motif-preview-stage" data-action="open-motif-picker" title="Clic para elegir entre los 15 motivos base">
        ${renderMotifVisualHtml(selectedMotif.id, selectedMotif.name)}
        <span class="motif-preview-tag">${escapeHtml(selectedMotif.name)}</span>
      </div>
    `;
    let stageLabel = "Plantilla base";

    if (char.status === "generating") {
      stageLabel = "Generando IA";
      resultInner = `<div class="result-placeholder"><div class="spinner"></div>Creando personaje...</div>`;
    } else if (char.status === "ready" && char.processedDataUrl) {
      stageLabel = "Topper IA listo";
      resultInner = `<img src="${char.processedDataUrl}" alt="${char.name} generado" />`;
    } else if (char.status === "error") {
      stageLabel = "Plantilla base";
      resultInner = `
        <div class="motif-preview-stage" data-action="open-motif-picker" title="Clic para cambiar motivo">
          ${renderMotifVisualHtml(selectedMotif.id, selectedMotif.name)}
          <span class="motif-preview-tag">⚠️ Reintentar</span>
        </div>
      `;
    }

    card.innerHTML = `
      <div class="thumb-box">
        <span class="thumb-label">Foto original</span>
        <img class="face-thumb" src="${char.facePreviewUrl}" alt="${char.name}" />
      </div>

      <div class="thumb-box">
        <span class="thumb-label">${stageLabel}</span>
        <div class="result-stage">${resultInner}</div>
      </div>

      <div class="char-fields">
        <div class="char-row">
          <div class="field-group">
            <label>Nombre</label>
            <input type="text" data-field="name" value="${escapeHtml(char.name)}" placeholder="Ej: Sofi" />
          </div>
          <div class="field-group">
            <label>Motivo navideño (15 opciones)</label>
            <div class="motif-select-row">
              <select data-field="motifId">${motifOptions}</select>
              <button type="button" class="btn-pick-motif" data-action="open-motif-picker" title="Ver los 15 motivos con ilustración">
                🎨 Ver
              </button>
            </div>
          </div>
        </div>

        <div class="field-group">
          <label>Nota opcional para la IA</label>
          <input
            type="text"
            data-field="extraNotes"
            value="${escapeHtml(char.extraNotes)}"
            placeholder="Ej: mantener anteojos, cabello atado, sin orejas puntiagudas..."
          />
        </div>

        ${char.errorMessage ? `<div class="char-error">${escapeHtml(char.errorMessage)}</div>` : ""}

        <div class="char-bottom-bar">
          <div class="copies-control">
            <span>Copias en A4:</span>
            <div class="stepper">
              <button type="button" data-action="dec-copies" title="Menos copias">−</button>
              <span>${char.copies}</span>
              <button type="button" data-action="inc-copies" title="Más copias">+</button>
            </div>
          </div>

          <div class="char-actions">
            <button
              type="button"
              class="btn btn-primary"
              data-action="generate"
              ${char.status === "generating" ? "disabled" : ""}
            >
              ${char.status === "ready" ? "🔄 Regenerar" : "✨ Generar con IA"}
            </button>
            ${
              char.status === "ready"
                ? `<button type="button" class="btn btn-secondary" data-action="download-png" title="Descargar PNG individual">PNG</button>`
                : ""
            }
            <button
              type="button"
              class="btn btn-ghost"
              data-action="remove"
              ${char.status === "generating" ? "disabled" : ""}
              title="Eliminar"
            >
              🗑️
            </button>
          </div>
        </div>
      </div>
    `;

    card.querySelector('[data-field="name"]').addEventListener("input", (e) => {
      char.name = e.target.value;
    });

    card.querySelector('[data-field="motifId"]').addEventListener("change", (e) => {
      char.motifId = e.target.value;
      renderCharactersList();
    });

    card.querySelectorAll('[data-action="open-motif-picker"]').forEach((el) => {
      el.addEventListener("click", () => openMotifModal(char.id));
    });

    card.querySelector('[data-field="extraNotes"]').addEventListener("input", (e) => {
      char.extraNotes = e.target.value;
    });

    card.querySelector('[data-action="dec-copies"]').addEventListener("click", async () => {
      char.copies = Math.max(0, char.copies - 1);
      renderCharactersList();
      await updateA4Preview();
    });

    card.querySelector('[data-action="inc-copies"]').addEventListener("click", async () => {
      char.copies = Math.min(30, char.copies + 1);
      renderCharactersList();
      await updateA4Preview();
    });

    card.querySelector('[data-action="generate"]').addEventListener("click", () => {
      generateCharacter(char.id);
    });

    const pngBtn = card.querySelector('[data-action="download-png"]');
    if (pngBtn) {
      pngBtn.addEventListener("click", () => downloadSinglePng(char));
    }

    card.querySelector('[data-action="remove"]').addEventListener("click", async () => {
      state.characters = state.characters.filter((c) => c.id !== char.id);
      renderCharactersList();
      await updateA4Preview();
    });

    dom.charactersList.appendChild(card);
  }
}

async function updateA4Preview() {
  const readyChars = state.characters.filter(
    (c) => c.status === "ready" && c.processedDataUrl && c.copies > 0
  );

  const pages = packItemsIntoA4Pages(readyChars, state.signs, {
    targetHeightCm: state.targetHeightCm,
    marginMm: state.marginMm,
    gapMm: state.gapMm,
    includeMirror: state.includeMirror,
  });

  state.a4Pages = pages;

  const totalFigures = pages.reduce((acc, p) => acc + p.placements.length, 0);
  const mirrorNote = state.includeMirror ? ` (${totalFigures / 2} pares doble faz)` : "";
  dom.sheetSummaryBadge.textContent =
    pages.length > 0
      ? `${totalFigures} ${totalFigures === 1 ? "figura" : "figuras"}${mirrorNote} · ${pages.length} ${pages.length === 1 ? "hoja A4" : "hojas A4"}`
      : "0 figuras";

  dom.exportPdfBtn.disabled = pages.length === 0;

  if (pages.length === 0) {
    dom.a4PreviewContainer.innerHTML = `
      <div class="a4-empty">
        <div class="a4-placeholder-sheet">
          <span>Vista previa A4</span>
          <small>Generá al menos un personaje para ver cómo se acomoda en la hoja</small>
        </div>
      </div>
    `;
    return;
  }

  dom.a4PreviewContainer.innerHTML = "";
  for (const page of pages) {
    const wrapper = document.createElement("div");
    wrapper.className = "a4-page-wrapper";

    const canvas = document.createElement("canvas");
    canvas.className = "a4-page-canvas";
    wrapper.appendChild(canvas);

    const caption = document.createElement("span");
    caption.className = "a4-page-caption";
    caption.textContent = `Hoja ${page.pageNumber} de ${pages.length} — ${page.placements.length} figuras (${state.targetHeightCm.toFixed(1)} cm de alto)`;
    wrapper.appendChild(caption);

    dom.a4PreviewContainer.appendChild(wrapper);

    await renderPagePreviewToCanvas(canvas, page, {
      marginMm: state.marginMm,
      previewWidthPx: 380,
    });
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bindGlobalEvents() {
  dom.pickFilesBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.fileInput.click();
  });

  dom.dropzone.addEventListener("click", () => dom.fileInput.click());
  dom.dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      dom.fileInput.click();
    }
  });

  dom.fileInput.addEventListener("change", (e) => {
    handleFilesAdded(e.target.files);
    dom.fileInput.value = "";
  });

  dom.dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dom.dropzone.classList.add("dragover");
  });

  dom.dropzone.addEventListener("dragleave", () => {
    dom.dropzone.classList.remove("dragover");
  });

  dom.dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dom.dropzone.classList.remove("dragover");
    handleFilesAdded(e.dataTransfer.files);
  });

  dom.generateAllBtn.addEventListener("click", generateAllPending);
  dom.clearAllBtn.addEventListener("click", async () => {
    state.characters = [];
    renderCharactersList();
    await updateA4Preview();
  });

  const syncHeightUI = async (val) => {
    state.targetHeightCm = Number(val);
    dom.heightRange.value = String(state.targetHeightCm);
    dom.heightValueLabel.textContent = `${state.targetHeightCm.toFixed(1)} cm`;
    document.querySelectorAll(".preset-pills .pill").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.height) === state.targetHeightCm);
    });
    await updateA4Preview();
  };

  dom.heightRange.addEventListener("input", (e) => syncHeightUI(e.target.value));

  document.querySelectorAll(".preset-pills .pill").forEach((btn) => {
    btn.addEventListener("click", () => syncHeightUI(btn.dataset.height));
  });

  dom.marginInput.addEventListener("change", async (e) => {
    state.marginMm = Math.max(5, Math.min(25, Number(e.target.value) || 10));
    dom.marginInput.value = String(state.marginMm);
    await updateA4Preview();
  });

  dom.gapInput.addEventListener("change", async (e) => {
    state.gapMm = Math.max(2, Math.min(20, Number(e.target.value) || 5));
    dom.gapInput.value = String(state.gapMm);
    await updateA4Preview();
  });

  dom.cutlineToggle.addEventListener("change", async (e) => {
    state.showCutLine = e.target.checked;
    await reprocessAllStickers();
  });

  dom.mirrorToggle.addEventListener("change", async (e) => {
    state.includeMirror = e.target.checked;
    await updateA4Preview();
  });

  dom.closeMotifModalBtn.addEventListener("click", closeMotifModal);
  dom.motifModal.addEventListener("click", (e) => {
    if (e.target === dom.motifModal) closeMotifModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dom.motifModal.classList.contains("hidden")) {
      closeMotifModal();
    }
  });

  dom.exportPdfBtn.addEventListener("click", () => {
    if (state.a4Pages.length === 0) return;
    exportPagesToPdf(state.a4Pages, "toppers-navidenos-A4.pdf");
    showToast("¡PDF A4 descargado listo para imprimir!", "success");
  });

  // Cartelitos navideños
  dom.signTextInput.addEventListener("input", updateSignBuilderPreview);
  dom.signStyleSelect.addEventListener("change", updateSignBuilderPreview);
  dom.addSignBtn.addEventListener("click", addSignToSheet);
}

// Inicialización
initSignBuilderUI();
renderMotifsGallery();
bindGlobalEvents();
checkServerHealth();
renderCharactersList();
