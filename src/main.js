import { getMotifById, MOTIFS } from "./motifs.js";
import { getMotifPreviewSvg } from "./motifPreviews.js";
import { prepareUploadedFace, processCharacterSticker } from "./imageProcessor.js";
import { renderSignSticker, SIGN_STYLES } from "./signRenderer.js";
import {
  packItemsIntoA4Pages,
  renderPagePreviewToCanvas,
  exportPagesToPdf,
} from "./a4Layout.js";
import {
  deleteFromLibrary,
  deleteProject,
  getActiveProjectId,
  getProject,
  listLibrary,
  listProjects,
  saveProject,
  saveToLibrary,
  setActiveProjectId,
} from "./storage.js";

function defaultProjectName() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `Proyecto ${dd}/${mm} ${hh}:${min}`;
}

function uid(prefix = "char") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const state = {
  projectId: uid("proj"),
  projectName: defaultProjectName(),
  projectCreatedAt: Date.now(),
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
  projectNameInput: document.getElementById("project-name-input"),
  autosaveStatus: document.getElementById("autosave-status"),
  newProjectBtn: document.getElementById("new-project-btn"),
  openProjectsBtn: document.getElementById("open-projects-btn"),
  openLibraryBtn: document.getElementById("open-library-btn"),
  projectsCountBadge: document.getElementById("projects-count-badge"),
  libraryCountBadge: document.getElementById("library-count-badge"),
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
  projectsModal: document.getElementById("projects-modal"),
  projectsModalList: document.getElementById("projects-modal-list"),
  closeProjectsModalBtn: document.getElementById("close-projects-modal-btn"),
  libraryModal: document.getElementById("library-modal"),
  libraryModalGrid: document.getElementById("library-modal-grid"),
  closeLibraryModalBtn: document.getElementById("close-library-modal-btn"),
  signLivePreview: document.getElementById("sign-live-preview"),
  signTextInput: document.getElementById("sign-text-input"),
  signStyleSelect: document.getElementById("sign-style-select"),
  signWidthInput: document.getElementById("sign-width-input"),
  addSignBtn: document.getElementById("add-sign-btn"),
  signsList: document.getElementById("signs-list"),
};

let activeModalCharId = null;
let saveTimer = null;

function showToast(message, type = "info") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  dom.toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3800);
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDateShort(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* =========================================================
   PERSISTENCIA LOCAL (IndexedDB): Proyectos + Biblioteca IA
   ========================================================= */

function buildCurrentProjectRecord() {
  const cleanCharacters = state.characters.map((c) => ({
    ...c,
    status: c.status === "generating" ? "idle" : c.status,
  }));

  const firstReady = cleanCharacters.find((c) => c.processedDataUrl);
  const firstFace = cleanCharacters[0];
  const firstSign = state.signs[0];
  const previewThumb =
    firstReady?.processedDataUrl ||
    firstFace?.facePreviewUrl ||
    firstSign?.processedDataUrl ||
    null;

  return {
    id: state.projectId,
    name: state.projectName.trim() || defaultProjectName(),
    createdAt: state.projectCreatedAt,
    updatedAt: Date.now(),
    targetHeightCm: state.targetHeightCm,
    marginMm: state.marginMm,
    gapMm: state.gapMm,
    showCutLine: state.showCutLine,
    includeMirror: state.includeMirror,
    characters: cleanCharacters,
    signs: state.signs,
    previewThumb,
  };
}

async function refreshStorageBadges() {
  try {
    const [projects, library] = await Promise.all([listProjects(), listLibrary()]);
    dom.projectsCountBadge.textContent = String(projects.length);
    dom.libraryCountBadge.textContent = String(library.length);
  } catch (err) {
    console.warn("No se pudo leer IndexedDB:", err);
  }
}

async function persistCurrentProjectNow() {
  try {
    dom.autosaveStatus.textContent = "💾 Guardando...";
    const record = buildCurrentProjectRecord();
    await saveProject(record);
    await setActiveProjectId(record.id);
    await refreshStorageBadges();
    dom.autosaveStatus.textContent = "💾 Guardado";
  } catch (err) {
    console.warn("Error al guardar proyecto en IndexedDB:", err);
    dom.autosaveStatus.textContent = "⚠️ Sin guardado local";
  }
}

function scheduleSaveProject(delayMs = 250) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistCurrentProjectNow();
  }, delayMs);
}

async function applyProjectToState(project) {
  state.projectId = project.id || uid("proj");
  state.projectName = project.name || defaultProjectName();
  state.projectCreatedAt = project.createdAt || Date.now();
  state.characters = Array.isArray(project.characters) ? project.characters : [];
  state.signs = Array.isArray(project.signs) ? project.signs : [];
  state.targetHeightCm = Number(project.targetHeightCm) || 7.0;
  state.marginMm = Number(project.marginMm) || 10;
  state.gapMm = Number(project.gapMm) || 5;
  state.showCutLine = project.showCutLine !== false;
  state.includeMirror = Boolean(project.includeMirror);

  // Sincronizamos controles de UI
  dom.projectNameInput.value = state.projectName;
  dom.heightRange.value = String(state.targetHeightCm);
  dom.heightValueLabel.textContent = `${state.targetHeightCm.toFixed(1)} cm`;
  document.querySelectorAll(".preset-pills .pill").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.height) === state.targetHeightCm);
  });
  dom.marginInput.value = String(state.marginMm);
  dom.gapInput.value = String(state.gapMm);
  dom.cutlineToggle.checked = state.showCutLine;
  dom.mirrorToggle.checked = state.includeMirror;

  updateSignBuilderPreview();
  renderCharactersList();
  renderSignsList();
  await updateA4Preview();
}

async function restoreInitialProject() {
  try {
    const activeId = await getActiveProjectId();
    let project = activeId ? await getProject(activeId) : null;
    if (!project) {
      const all = await listProjects();
      project = all[0] || null;
    }

    if (project) {
      await applyProjectToState(project);
      await refreshStorageBadges();
      const count = (project.characters?.length || 0) + (project.signs?.length || 0);
      if (count > 0) {
        showToast(`💾 Proyecto "${project.name}" recuperado automáticamente`, "success");
      }
      return;
    }
  } catch (err) {
    console.warn("No se pudo restaurar proyecto anterior:", err);
  }

  dom.projectNameInput.value = state.projectName;
  await refreshStorageBadges();
}

async function startNewProject() {
  // Si el proyecto actual tiene contenido, nos aseguramos de dejarlo guardado antes de abrir uno nuevo
  if (state.characters.length > 0 || state.signs.length > 0) {
    await persistCurrentProjectNow();
  }

  const fresh = {
    id: uid("proj"),
    name: defaultProjectName(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    targetHeightCm: 7.0,
    marginMm: 10,
    gapMm: 5,
    showCutLine: true,
    includeMirror: false,
    characters: [],
    signs: [],
    previewThumb: null,
  };

  await applyProjectToState(fresh);
  await setActiveProjectId(fresh.id);
  await refreshStorageBadges();
  showToast("✨ Nuevo proyecto listo (el anterior quedó guardado en Mis proyectos)", "success");
}

async function openProjectsModal() {
  // Guardamos el estado actual antes de listar para que aparezca actualizado
  if (state.characters.length > 0 || state.signs.length > 0) {
    await persistCurrentProjectNow();
  }

  const projects = await listProjects();
  dom.projectsModalList.innerHTML = "";

  if (projects.length === 0) {
    dom.projectsModalList.innerHTML =
      '<div class="modal-empty">Todavía no tenés proyectos guardados en este dispositivo.</div>';
  } else {
    for (const proj of projects) {
      const isActive = proj.id === state.projectId;
      const charsCount = proj.characters?.length || 0;
      const readyCount = (proj.characters || []).filter((c) => c.status === "ready").length;
      const signsCount = proj.signs?.length || 0;

      const card = document.createElement("div");
      card.className = `saved-project-card ${isActive ? "active" : ""}`;
      card.innerHTML = `
        ${
          proj.previewThumb
            ? `<img class="saved-project-thumb" src="${proj.previewThumb}" alt="${escapeHtml(proj.name)}" />`
            : `<div class="saved-project-thumb">🎄</div>`
        }
        <div class="saved-project-meta">
          <strong>${escapeHtml(proj.name)} ${isActive ? "(actual)" : ""}</strong>
          <small>${charsCount} fotos (${readyCount} listos) · ${signsCount} cartelitos · ${formatDateShort(proj.updatedAt)}</small>
        </div>
        <div class="saved-project-actions">
          ${
            !isActive
              ? `<button type="button" class="btn btn-primary" data-action="load">Abrir</button>`
              : ""
          }
          <button type="button" class="btn btn-ghost" data-action="delete" title="Eliminar proyecto">🗑️</button>
        </div>
      `;

      const loadBtn = card.querySelector('[data-action="load"]');
      if (loadBtn) {
        loadBtn.addEventListener("click", async () => {
          const full = await getProject(proj.id);
          if (full) {
            await applyProjectToState(full);
            await setActiveProjectId(full.id);
            closeProjectsModal();
            showToast(`📁 Proyecto "${full.name}" cargado`, "success");
          }
        });
      }

      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        await deleteProject(proj.id);
        if (proj.id === state.projectId) {
          await startNewProject();
        }
        await refreshStorageBadges();
        await openProjectsModal();
      });

      dom.projectsModalList.appendChild(card);
    }
  }

  dom.projectsModal.classList.remove("hidden");
}

function closeProjectsModal() {
  dom.projectsModal.classList.add("hidden");
}

async function openLibraryModal() {
  const items = await listLibrary();
  dom.libraryModalGrid.innerHTML = "";

  if (items.length === 0) {
    dom.libraryModalGrid.innerHTML =
      '<div class="modal-empty" style="grid-column:1/-1">Todavía no generaste personajes con IA en este dispositivo. Apenas generes uno, se guarda acá automáticamente.</div>';
  } else {
    for (const item of items) {
      const motif = getMotifById(item.motifId);
      const card = document.createElement("div");
      card.className = "library-card";
      card.innerHTML = `
        <div class="library-card-img">
          <img src="${item.processedDataUrl}" alt="${escapeHtml(item.name)}" />
        </div>
        <strong>${escapeHtml(item.name)}</strong>
        <small>${motif.emoji} ${escapeHtml(motif.name)} · ${formatDateShort(item.createdAt)}</small>
        <div class="library-card-actions">
          <button type="button" class="btn btn-primary" data-action="reuse">+ Sumar</button>
          <button type="button" class="btn btn-ghost" data-action="delete" title="Borrar de biblioteca">🗑️</button>
        </div>
      `;

      card.querySelector('[data-action="reuse"]').addEventListener("click", async () => {
        const processed = item.rawGeneratedDataUrl
          ? await processCharacterSticker(item.rawGeneratedDataUrl, {
              isNativeTransparent: item.isNativeTransparent !== false,
              showCutLine: state.showCutLine,
            })
          : {
              dataUrl: item.processedDataUrl,
              mirroredDataUrl: item.mirroredDataUrl,
              aspectRatio: item.aspectRatio || 0.75,
            };

        state.characters.push({
          id: uid("char"),
          name: item.name,
          facePreviewUrl: item.facePreviewUrl || item.processedDataUrl,
          faceBase64: item.faceBase64 || "",
          faceMimeType: item.faceMimeType || "image/jpeg",
          motifId: item.motifId,
          extraNotes: item.extraNotes || "",
          copies: 2,
          status: "ready",
          errorMessage: "",
          rawGeneratedDataUrl: item.rawGeneratedDataUrl,
          isNativeTransparent: item.isNativeTransparent !== false,
          processedDataUrl: processed.dataUrl,
          mirroredDataUrl: processed.mirroredDataUrl,
          aspectRatio: processed.aspectRatio,
        });

        renderCharactersList();
        await updateA4Preview();
        await persistCurrentProjectNow();
        closeLibraryModal();
        showToast(`"${item.name}" sumado a tu proyecto sin gastar IA`, "success");
      });

      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        await deleteFromLibrary(item.id);
        await refreshStorageBadges();
        await openLibraryModal();
      });

      dom.libraryModalGrid.appendChild(card);
    }
  }

  dom.libraryModal.classList.remove("hidden");
}

function closeLibraryModal() {
  dom.libraryModal.classList.add("hidden");
}

/* =========================================================
   SERVIDOR Y GALERÍA DE 15 MOTIVOS
   ========================================================= */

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
        scheduleSaveProject();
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

/* =========================================================
   PERSONAJES Y GENERACIÓN CON IA
   ========================================================= */

async function handleFilesAdded(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
  if (files.length === 0) return;

  for (const file of files) {
    try {
      const prepared = await prepareUploadedFace(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "").slice(0, 28);
      const autoMotif = MOTIFS[state.characters.length % MOTIFS.length];

      state.characters.push({
        id: uid("char"),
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
  await persistCurrentProjectNow();
}

async function generateCharacter(charId) {
  const char = state.characters.find((c) => c.id === charId);
  if (!char || char.status === "generating") return;

  if (!state.serverReady) {
    showToast("Falta configurar OPENAI_API_KEY en el servidor (.env).", "error");
    return;
  }

  if (!char.faceBase64) {
    showToast("Este personaje reutilizado no tiene foto base para regenerar.", "error");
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

    // Guardamos automáticamente en la biblioteca local de personajes ya creados
    await saveToLibrary({
      id: uid("lib"),
      name: char.name,
      motifId: char.motifId,
      extraNotes: char.extraNotes,
      facePreviewUrl: char.facePreviewUrl,
      faceBase64: char.faceBase64,
      faceMimeType: char.faceMimeType,
      rawGeneratedDataUrl: char.rawGeneratedDataUrl,
      isNativeTransparent: char.isNativeTransparent,
      processedDataUrl: char.processedDataUrl,
      mirroredDataUrl: char.mirroredDataUrl,
      aspectRatio: char.aspectRatio,
      createdAt: Date.now(),
    });

    showToast(`¡${char.name} quedó listo y guardado!`, "success");
  } catch (err) {
    char.status = "error";
    char.errorMessage = err.message || "Error al generar el personaje.";
    showToast(char.errorMessage, "error");
  }

  renderCharactersList();
  await updateA4Preview();
  await persistCurrentProjectNow();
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
  scheduleSaveProject();
}

/* =========================================================
   CARTELITOS NAVIDEÑOS
   ========================================================= */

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
    id: uid("sign"),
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
  await persistCurrentProjectNow();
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
      scheduleSaveProject();
    });

    row.querySelector('[data-action="inc-width"]').addEventListener("click", async () => {
      sign.widthCm = Math.min(18, Math.round((sign.widthCm + 0.5) * 10) / 10);
      renderSignsList();
      await updateA4Preview();
      scheduleSaveProject();
    });

    row.querySelector('[data-action="dec"]').addEventListener("click", async () => {
      sign.copies = Math.max(1, sign.copies - 1);
      renderSignsList();
      await updateA4Preview();
      scheduleSaveProject();
    });

    row.querySelector('[data-action="inc"]').addEventListener("click", async () => {
      sign.copies = Math.min(30, sign.copies + 1);
      renderSignsList();
      await updateA4Preview();
      scheduleSaveProject();
    });

    row.querySelector('[data-action="remove"]').addEventListener("click", async () => {
      state.signs = state.signs.filter((s) => s.id !== sign.id);
      renderSignsList();
      await updateA4Preview();
      scheduleSaveProject();
    });

    dom.signsList.appendChild(row);
  }
}

function downloadSinglePng(char) {
  if (!char.processedDataUrl) return;
  const a = document.createElement("a");
  a.href = char.processedDataUrl;
  a.download = `${char.name.replace(/\s+/g, "-").toLowerCase()}-topper.png`;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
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
        <p>Todavía no cargaste ninguna foto en este proyecto.</p>
        <p class="empty-sub">Subí caritas arriba o reutilizá personajes desde "🗂️ Ya creados".</p>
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
              title="Quitar de este proyecto"
            >
              🗑️
            </button>
          </div>
        </div>
      </div>
    `;

    card.querySelector('[data-field="name"]').addEventListener("input", (e) => {
      char.name = e.target.value;
      scheduleSaveProject(400);
    });

    card.querySelector('[data-field="motifId"]').addEventListener("change", (e) => {
      char.motifId = e.target.value;
      renderCharactersList();
      scheduleSaveProject();
    });

    card.querySelectorAll('[data-action="open-motif-picker"]').forEach((el) => {
      el.addEventListener("click", () => openMotifModal(char.id));
    });

    card.querySelector('[data-field="extraNotes"]').addEventListener("input", (e) => {
      char.extraNotes = e.target.value;
      scheduleSaveProject(400);
    });

    card.querySelector('[data-action="dec-copies"]').addEventListener("click", async () => {
      char.copies = Math.max(0, char.copies - 1);
      renderCharactersList();
      await updateA4Preview();
      scheduleSaveProject();
    });

    card.querySelector('[data-action="inc-copies"]').addEventListener("click", async () => {
      char.copies = Math.min(30, char.copies + 1);
      renderCharactersList();
      await updateA4Preview();
      scheduleSaveProject();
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
      scheduleSaveProject();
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
          <small>Generá al menos un personaje o agregá un cartelito para ver cómo se acomoda en la hoja</small>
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

function bindGlobalEvents() {
  // Proyecto actual y modales de almacenamiento
  dom.projectNameInput.addEventListener("input", (e) => {
    state.projectName = e.target.value;
    scheduleSaveProject(400);
  });

  dom.newProjectBtn.addEventListener("click", startNewProject);
  dom.openProjectsBtn.addEventListener("click", openProjectsModal);
  dom.openLibraryBtn.addEventListener("click", openLibraryModal);

  dom.closeProjectsModalBtn.addEventListener("click", closeProjectsModal);
  dom.projectsModal.addEventListener("click", (e) => {
    if (e.target === dom.projectsModal) closeProjectsModal();
  });

  dom.closeLibraryModalBtn.addEventListener("click", closeLibraryModal);
  dom.libraryModal.addEventListener("click", (e) => {
    if (e.target === dom.libraryModal) closeLibraryModal();
  });

  // Dropzone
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
    scheduleSaveProject();
  });

  const syncHeightUI = async (val) => {
    state.targetHeightCm = Number(val);
    dom.heightRange.value = String(state.targetHeightCm);
    dom.heightValueLabel.textContent = `${state.targetHeightCm.toFixed(1)} cm`;
    document.querySelectorAll(".preset-pills .pill").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.height) === state.targetHeightCm);
    });
    await updateA4Preview();
    scheduleSaveProject(350);
  };

  dom.heightRange.addEventListener("input", (e) => syncHeightUI(e.target.value));

  document.querySelectorAll(".preset-pills .pill").forEach((btn) => {
    btn.addEventListener("click", () => syncHeightUI(btn.dataset.height));
  });

  dom.marginInput.addEventListener("change", async (e) => {
    state.marginMm = Math.max(5, Math.min(25, Number(e.target.value) || 10));
    dom.marginInput.value = String(state.marginMm);
    await updateA4Preview();
    scheduleSaveProject();
  });

  dom.gapInput.addEventListener("change", async (e) => {
    state.gapMm = Math.max(2, Math.min(20, Number(e.target.value) || 5));
    dom.gapInput.value = String(state.gapMm);
    await updateA4Preview();
    scheduleSaveProject();
  });

  dom.cutlineToggle.addEventListener("change", async (e) => {
    state.showCutLine = e.target.checked;
    await reprocessAllStickers();
  });

  dom.mirrorToggle.addEventListener("change", async (e) => {
    state.includeMirror = e.target.checked;
    await updateA4Preview();
    scheduleSaveProject();
  });

  dom.closeMotifModalBtn.addEventListener("click", closeMotifModal);
  dom.motifModal.addEventListener("click", (e) => {
    if (e.target === dom.motifModal) closeMotifModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!dom.motifModal.classList.contains("hidden")) closeMotifModal();
    if (!dom.projectsModal.classList.contains("hidden")) closeProjectsModal();
    if (!dom.libraryModal.classList.contains("hidden")) closeLibraryModal();
  });

  dom.exportPdfBtn.addEventListener("click", async () => {
    if (state.a4Pages.length === 0) return;
    const originalLabel = dom.exportPdfBtn.textContent;
    dom.exportPdfBtn.disabled = true;
    dom.exportPdfBtn.textContent = "⏳ Preparando PDF A4...";

    try {
      const slug = (state.projectName || "toppers-navidenos")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const filename = `${slug || "toppers-navidenos"}-A4.pdf`;
      const result = await exportPagesToPdf(state.a4Pages, filename);
      if (result?.status === "saved") {
        showToast("¡PDF A4 guardado en la carpeta elegida!", "success");
      } else if (result?.status === "downloaded") {
        showToast("¡PDF A4 descargado listo para imprimir!", "success");
      } else if (result?.status === "shared") {
        showToast("¡PDF A4 listo en el menú de compartir / Archivos!", "success");
      }
    } catch (err) {
      console.error("Error al exportar PDF:", err);
      showToast("No se pudo generar el PDF. Intentá nuevamente.", "error");
    } finally {
      dom.exportPdfBtn.textContent = originalLabel;
      dom.exportPdfBtn.disabled = state.a4Pages.length === 0;
    }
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
restoreInitialProject();
