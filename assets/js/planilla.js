// ============================================
// PLANILLA TÉCNICA – LÓGICA COMPLETA
// ============================================

// -------------------------
// CONFIGURACIÓN BÁSICA
// -------------------------

const LIFTS = [
  { id: "arranque", label: "Arranque" },
  { id: "envion", label: "Envión" },
];

const ATTEMPTS = 3;

// Fases y grupos
const phases = [
  {
    id: "primero",
    label: "Primero",
    groups: [
      {
        id: "movInicialTiron",
        label: "Movimiento inicial del tirón",
        items: [
          { id: "intento", label: "Intento correcto", value: 1 },
          { id: "pies", label: "Pies", value: 1 },
          { id: "espalda", label: "Espalda", value: 1 },
          { id: "brazos", label: "Brazos", value: 1 },
          { id: "hombros", label: "Hombros", value: 1 },
        ],
      },
      {
        id: "empuje",
        label: "Empuje",
        items: [
          { id: "cadera", label: "Cadera", value: 1 },
          { id: "cabeza", label: "Cabeza", value: 1 },
          { id: "pies", label: "Pies", value: 1 },
        ],
      },
    ],
  },
  {
    id: "segundo",
    label: "Segundo",
    groups: [
      {
        id: "recepcion",
        label: "Recepción",
        items: [
          { id: "pies", label: "Pies", value: 1 },
          { id: "rodillas", label: "Rodillas", value: 1 },
          { id: "cadera", label: "Cadera", value: 1 },
          { id: "espalda", label: "Espalda", value: 1 },
          { id: "brazos", label: "Brazos", value: 1 },
          { id: "codos", label: "Codos", value: 1 },
        ],
      },
      {
        id: "estabilizacion",
        label: "Estabilización",
        items: [
          { id: "equilibrio", label: "Equilibrio", value: 1 },
          { id: "control", label: "Control", value: 1 },
        ],
      },
    ],
  },
  {
    id: "tercero",
    label: "Tercero",
    groups: [
      {
        id: "finalizacion",
        label: "Finalización",
        items: [
          { id: "posicionFinal", label: "Posición final", value: 1 },
          { id: "bajadaBarra", label: "Bajada de la barra", value: 1 },
          { id: "estabilidad", label: "Estabilidad", value: 1 },
        ],
      },
    ],
  },
];

// Estado actual de navegación
let currentLift = "arranque";
let currentAttempt = 1;

// Estado técnico de tildes
// state[liftId][attempt][phaseId][groupId][itemId] = true/false
const state = {};

// Datos vinculados a la planilla
const athleteData = {
  id: "",
  name: "",
  category: "",
  weight: "",
  competition: "",
  date: "",
  institucionId: "",
  entrenadorId: "",
  juezId: "",
};

// Estado de intentos: válido / nulo
// attemptStatus[liftId][attempt] = { valido, nulo }
const attemptStatus = {};

// -------------------------
// DATOS DESDE localStorage
// -------------------------

const STORAGE_KEYS = {
  instituciones: "peso_instituciones",
  atletas: "peso_atletas",
  entrenadores: "peso_entrenadores",
  jueces: "peso_jueces",
};

let instituciones = [];
let atletas = [];
let entrenadores = [];
let jueces = [];

function loadArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Error al leer", key, e);
    return [];
  }
}

function getInstitucionById(id) {
  if (!id) return null;
  return instituciones.find((i) => i.id === id) || null;
}

function getAtletaById(id) {
  if (!id) return null;
  return atletas.find((a) => a.id === id) || null;
}

function getEntrenadorById(id) {
  if (!id) return null;
  return entrenadores.find((e) => e.id === id) || null;
}

function getJuezById(id) {
  if (!id) return null;
  return jueces.find((j) => j.id === id) || null;
}

// -------------------------
// Helpers de estado técnico
// -------------------------

function setItemState(liftId, attempt, phaseId, groupId, itemId, isChecked) {
  if (!state[liftId]) state[liftId] = {};
  if (!state[liftId][attempt]) state[liftId][attempt] = {};
  if (!state[liftId][attempt][phaseId]) state[liftId][attempt][phaseId] = {};
  if (!state[liftId][attempt][phaseId][groupId])
    state[liftId][attempt][phaseId][groupId] = {};
  state[liftId][attempt][phaseId][groupId][itemId] = isChecked;
}

function getItemState(liftId, attempt, phaseId, groupId, itemId) {
  return !!(
    state[liftId]?.[attempt]?.[phaseId]?.[groupId]?.[itemId]
  );
}

function getItemValue(phaseId, groupId, itemId) {
  for (const phase of phases) {
    if (phase.id !== phaseId) continue;
    for (const group of phase.groups) {
      if (group.id !== groupId) continue;
      const item = group.items.find((i) => i.id === itemId);
      if (item) return item.value;
    }
  }
  return 0;
}

function getAttemptStatus(liftId, attempt) {
  if (!attemptStatus[liftId]) attemptStatus[liftId] = {};
  if (!attemptStatus[liftId][attempt]) {
    attemptStatus[liftId][attempt] = { valido: false, nulo: false };
  }
  return attemptStatus[liftId][attempt];
}

function isAttemptFinished(liftId, attempt) {
  const st = getAttemptStatus(liftId, attempt);
  return !!(st.valido || st.nulo);
}

/**
 * Regla deportiva de acceso:
 * - Arranque:
 *   intento 1: siempre habilitado
 *   intento 2: sólo si intento 1 de Arranque está finalizado
 *   intento 3: sólo si intento 2 de Arranque está finalizado
 * - Envión:
 *   intento 1: sólo si intento 3 de Arranque está finalizado
 *   intento 2: sólo si intento 1 de Envión está finalizado
 *   intento 3: sólo si intento 2 de Envión está finalizado
 */
function canAccessAttempt(liftId, attempt) {
  if (liftId === "arranque") {
    if (attempt === 1) return true;
    if (attempt === 2) return isAttemptFinished("arranque", 1);
    if (attempt === 3) return isAttemptFinished("arranque", 2);
  } else if (liftId === "envion") {
    if (!isAttemptFinished("arranque", 3)) return false;
    if (attempt === 1) return true;
    if (attempt === 2) return isAttemptFinished("envion", 1);
    if (attempt === 3) return isAttemptFinished("envion", 2);
  }
  return false;
}

// -------------------------
// SELECTORES DE ATLETA / ENTRENADOR / JUEZ
// -------------------------

function populateSelectorsFromStorage() {
  // Atletas
  const athSelect = document.getElementById("athleteSelect");
  if (athSelect) {
    athSelect.innerHTML = "";
    const opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = "Seleccionar atleta";
    athSelect.appendChild(opt0);

    atletas.forEach((a) => {
      const opt = document.createElement("option");
      opt.value = a.id;
      const inst = getInstitucionById(a.institucionId);
      const instText = inst ? ` – ${inst.nombre}` : "";
      opt.textContent = `${a.nombre}${instText}`;
      athSelect.appendChild(opt);
    });
  }

  // Entrenadores
  const coachSelect = document.getElementById("coachSelect");
  if (coachSelect) {
    coachSelect.innerHTML = "";
    const opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = "Seleccionar entrenador";
    coachSelect.appendChild(opt0);

    entrenadores.forEach((e) => {
      const opt = document.createElement("option");
      opt.value = e.id;
      const inst = getInstitucionById(e.institucionId);
      const instText = inst ? ` – ${inst.nombre}` : "";
      opt.textContent = `${e.nombre}${instText}`;
      coachSelect.appendChild(opt);
    });
  }

  // Jueces
  const judgeSelect = document.getElementById("judgeSelect");
  if (judgeSelect) {
    judgeSelect.innerHTML = "";
    const opt0 = document.createElement("option");
    opt0.value = "";
    opt0.textContent = "Seleccionar juez";
    judgeSelect.appendChild(opt0);

    jueces.forEach((j) => {
      const opt = document.createElement("option");
      opt.value = j.id;
      opt.textContent = j.nombre;
      judgeSelect.appendChild(opt);
    });
  }
}

// -------------------------
// FORM HEADER (atleta, competencia, etc.)
// -------------------------

function setupAthleteForm() {
  const compInput = document.getElementById("competition");
  const dateInput = document.getElementById("date");

  if (compInput) {
    compInput.addEventListener("input", () => {
      athleteData.competition = compInput.value;
    });
  }
  if (dateInput) {
    dateInput.addEventListener("change", () => {
      athleteData.date = dateInput.value;
    });
  }

  const athSelect = document.getElementById("athleteSelect");
  if (athSelect) {
    athSelect.addEventListener("change", () => {
      const id = athSelect.value || "";
      athleteData.id = id;

      const a = getAtletaById(id);
      const nameInput = document.getElementById("athleteName");
      const catInput = document.getElementById("category");
      const weightInput = document.getElementById("athleteWeight");
      const instInput = document.getElementById("athleteInstitution");

      if (a) {
        athleteData.name = a.nombre;
        athleteData.category = a.categoria || "";
        athleteData.weight = a.pesoCorporal || "";
        athleteData.institucionId = a.institucionId || "";

        if (nameInput) nameInput.value = a.nombre;
        if (catInput) catInput.value = a.categoria || "";
        if (weightInput) weightInput.value = a.pesoCorporal || "";

        const inst = getInstitucionById(a.institucionId);
        if (instInput) instInput.value = inst ? inst.nombre : "";
      } else {
        athleteData.name = "";
        athleteData.category = "";
        athleteData.weight = "";
        athleteData.institucionId = "";
        if (nameInput) nameInput.value = "";
        if (catInput) catInput.value = "";
        if (weightInput) weightInput.value = "";
        if (instInput) instInput.value = "";
      }
    });
  }

  const coachSelect = document.getElementById("coachSelect");
  if (coachSelect) {
    coachSelect.addEventListener("change", () => {
      athleteData.entrenadorId = coachSelect.value || "";
    });
  }

  const judgeSelect = document.getElementById("judgeSelect");
  if (judgeSelect) {
    judgeSelect.addEventListener("change", () => {
      athleteData.juezId = judgeSelect.value || "";
    });
  }
}

// Botón "Guardar datos" – bloquea sólo encabezado
function setupHeaderLockButton() {
  const btn = document.getElementById("lockHeaderBtn");
  const statusSpan = document.getElementById("lockHeaderStatus");
  if (!btn || !statusSpan) return;

  let headerLocked = false;

  function applyLockedState() {
    const controlsIds = [
      "athleteSelect",
      "coachSelect",
      "judgeSelect",
      "competition",
      "date",
    ];

    controlsIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.disabled = headerLocked;
      }
    });

    if (headerLocked) {
      btn.textContent = "Datos bloqueados";
      btn.disabled = true;
      statusSpan.textContent =
        "Datos bloqueados (para cambiar, recargá la página)";
    } else {
      btn.textContent = "Guardar datos";
      statusSpan.textContent = "Datos editables";
    }
  }

  btn.addEventListener("click", () => {
    headerLocked = true;
    applyLockedState();
  });

  applyLockedState();
}

// -------------------------
// RENDER FASES / ACORDEÓN
// -------------------------

function renderPhases() {
  const container = document.getElementById("phasesContainer");
  if (!container) return;

  container.innerHTML = "";

  phases.forEach((phase, index) => {
    const phaseDiv = document.createElement("div");
    phaseDiv.className = "phase";

    const header = document.createElement("div");
    header.className = "phase-header";

    const headerMain = document.createElement("div");
    headerMain.className = "phase-header-main";

    const title = document.createElement("h2");
    title.className = "phase-title";
    title.textContent = phase.label;

    const subtitle = document.createElement("p");
    subtitle.className = "phase-subtitle";
    subtitle.textContent = `Fase ${phase.id}`;

    headerMain.appendChild(title);
    headerMain.appendChild(subtitle);

    const toggleSpan = document.createElement("span");
    toggleSpan.className = "phase-toggle-indicator";

    if (index === 0) {
      toggleSpan.textContent = "▼";
    } else {
      toggleSpan.textContent = "▶";
      phaseDiv.classList.add("collapsed");
    }

    header.appendChild(headerMain);
    header.appendChild(toggleSpan);
    phaseDiv.appendChild(header);

    const groupsContainer = document.createElement("div");
    groupsContainer.className = "groups";

    phase.groups.forEach((group) => {
      const groupDiv = document.createElement("div");
      groupDiv.className = "group";

      const groupTitle = document.createElement("h3");
      groupTitle.className = "group-title";
      groupTitle.textContent = group.label;
      groupDiv.appendChild(groupTitle);

      const itemsDiv = document.createElement("div");
      itemsDiv.className = "items";

      group.items.forEach((item) => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";

        checkbox.setAttribute("data-lift", currentLift);
        checkbox.setAttribute("data-attempt", String(currentAttempt));
        checkbox.setAttribute("data-phase", phase.id);
        checkbox.setAttribute("data-group", group.id);
        checkbox.setAttribute("data-item", item.id);

        checkbox.id = `chk_${phase.id}_${group.id}_${item.id}`;

        checkbox.checked = getItemState(
          currentLift,
          currentAttempt,
          phase.id,
          group.id,
          item.id
        );

        checkbox.addEventListener("change", () => {
          setItemState(
            currentLift,
            currentAttempt,
            phase.id,
            group.id,
            item.id,
            checkbox.checked
          );
          recalcTotals();
        });

        const label = document.createElement("label");
        label.setAttribute("for", checkbox.id);

        const itemText = document.createElement("span");
        itemText.textContent = item.label;

        const valueSpan = document.createElement("span");
        valueSpan.className = "value";
        valueSpan.textContent = `+${item.value} pts`;

        label.appendChild(checkbox);
        label.appendChild(itemText);
        label.appendChild(valueSpan);

        itemDiv.appendChild(label);
        itemsDiv.appendChild(itemDiv);
      });

      groupDiv.appendChild(itemsDiv);
      groupsContainer.appendChild(groupDiv);
    });

    phaseDiv.appendChild(groupsContainer);
    container.appendChild(phaseDiv);

    // Comportamiento acordeón
    header.addEventListener("click", () => {
      const isCurrentlyCollapsed = phaseDiv.classList.contains("collapsed");
      if (isCurrentlyCollapsed) {
        const allPhases = container.querySelectorAll(".phase");
        allPhases.forEach((p) => {
          p.classList.add("collapsed");
          const icon = p.querySelector(".phase-toggle-indicator");
          if (icon) icon.textContent = "▶";
        });

        phaseDiv.classList.remove("collapsed");
        toggleSpan.textContent = "▼";
      } else {
        phaseDiv.classList.add("collapsed");
        toggleSpan.textContent = "▶";
      }
    });
  });
}

// -------------------------
// INTENTO VÁLIDO / NULO
// -------------------------

function loadAttemptStatusIntoUI() {
  const chkValido = document.getElementById("chkIntentoValido");
  const chkNulo = document.getElementById("chkIntentoNulo");
  if (!chkValido || !chkNulo) return;

  const st = getAttemptStatus(currentLift, currentAttempt);

  // Siempre setear explícitamente según el estado de ese intento
  chkValido.checked = !!st.valido;
  chkNulo.checked = !!st.nulo;
}

function setupAttemptStatusUI() {
  const chkValido = document.getElementById("chkIntentoValido");
  const chkNulo = document.getElementById("chkIntentoNulo");
  if (!chkValido || !chkNulo) return;

  // -------- INTENTO VÁLIDO --------
  chkValido.addEventListener("change", () => {
    const st = getAttemptStatus(currentLift, currentAttempt);

    st.valido = chkValido.checked;
    if (st.valido) {
      st.nulo = false;
      chkNulo.checked = false;
    }

    recalcTotals();
    updateTabsAvailability();
    goToNextAttemptInSequence(); // 👈 abre automáticamente el siguiente intento
  });

  // -------- INTENTO NULO --------
  chkNulo.addEventListener("change", () => {
    const st = getAttemptStatus(currentLift, currentAttempt);

    st.nulo = chkNulo.checked;
    if (st.nulo) {
      st.valido = false;
      chkValido.checked = false;
    }

    recalcTotals();
    updateTabsAvailability();
    goToNextAttemptInSequence(); // 👈 mismo comportamiento que válido
  });
}

// -------------------------
// RECÁLCULO DE TOTALES
// -------------------------

function recalcTotals() {
  const totalsByLiftAttempt = {};
  const totalsByLiftAttemptPhase = {};

  LIFTS.forEach((lift) => {
    totalsByLiftAttempt[lift.id] = {};
    totalsByLiftAttemptPhase[lift.id] = {};

    for (let a = 1; a <= ATTEMPTS; a++) {
      totalsByLiftAttempt[lift.id][a] = 0;
      totalsByLiftAttemptPhase[lift.id][a] = {};

      const attemptState = state[lift.id]?.[a] || {};

      Object.keys(attemptState).forEach((phaseId) => {
        const groupsObj = attemptState[phaseId] || {};
        Object.keys(groupsObj).forEach((groupId) => {
          const itemsObj = groupsObj[groupId] || {};
          Object.keys(itemsObj).forEach((itemId) => {
            const isChecked = itemsObj[itemId];
            if (!isChecked) return;

            const val = getItemValue(phaseId, groupId, itemId) || 0;
            totalsByLiftAttempt[lift.id][a] += val;
            totalsByLiftAttemptPhase[lift.id][a][phaseId] ??= 0;
            totalsByLiftAttemptPhase[lift.id][a][phaseId] += val;
          });
        });
      });
    }
  });

  // Totales por intento (tabla)
  LIFTS.forEach((lift) => {
    for (let a = 1; a <= ATTEMPTS; a++) {
      const raw = totalsByLiftAttempt[lift.id][a] || 0;
      const st = getAttemptStatus(lift.id, a);
      const shown = st.nulo ? 0 : raw;

      const span = document.getElementById(`total_${lift.id}_${a}`);
      if (span) span.textContent = shown;
    }
  });

  // Mejores intentos válidos
  function bestOf(liftId) {
    let bestScore = -Infinity;
    let bestLabel = "-";

    for (let a = 1; a <= ATTEMPTS; a++) {
      const raw = totalsByLiftAttempt[liftId][a] || 0;
      const st = getAttemptStatus(liftId, a);
      if (!st.valido || st.nulo) continue;

      if (raw > bestScore) {
        bestScore = raw;
        bestLabel = `Intento ${a} (${raw} pts)`;
      }
    }

    if (bestScore === -Infinity) return { bestScore: 0, bestLabel: "-" };
    return { bestScore, bestLabel };
  }

  const bestA = bestOf("arranque");
  const bestE = bestOf("envion");

  const bestArranqueSpan = document.getElementById("bestArranque");
  const bestEnvionSpan = document.getElementById("bestEnvion");
  if (bestArranqueSpan) bestArranqueSpan.textContent = bestA.bestLabel;
  if (bestEnvionSpan) bestEnvionSpan.textContent = bestE.bestLabel;

  const totalOlimpico = bestA.bestScore + bestE.bestScore;
  const totalOlimpicoSpan = document.getElementById("totalOlimpico");
  if (totalOlimpicoSpan) totalOlimpicoSpan.textContent = totalOlimpico;

  // Detalle por fase (levantamiento / intento actual)
  const perPhase =
    (totalsByLiftAttemptPhase[currentLift] || {})[currentAttempt] || {};
  const perPhaseContainer = document.getElementById("perPhaseTotals");
  if (perPhaseContainer) {
    perPhaseContainer.innerHTML = "";
    phases.forEach((p) => {
      const val = perPhase[p.id] || 0;
      const span = document.createElement("span");
      span.className = "chip secondary";
      span.textContent = `${p.label}: ${val} pts`;
      perPhaseContainer.appendChild(span);
    });
  }

  return { totalsByLiftAttempt, bestA, bestE, totalOlimpico };
}

// Marca visualmente en qué levantamiento e intento estamos
function updateCurrentIndicator() {
  const ind = document.querySelector(".current-lift-indicator");
  if (!ind) return;
  ind.setAttribute("data-lift", currentLift);
  ind.setAttribute("data-attempt", String(currentAttempt));
}

// -------------------------
// TABS – HABILITACIÓN Y RESALTADO
// -------------------------

function updateTabsAvailability() {
  // LIFT TABS
  const liftTabs = document.querySelectorAll(".tab-lift");
  liftTabs.forEach((tab) => {
    const liftId = tab.dataset.lift;
    let enabled = true;

    if (liftId === "envion") {
      enabled = isAttemptFinished("arranque", 3);
    }

    tab.classList.toggle("disabled", !enabled);
    tab.classList.remove("next-target");

    if (enabled && liftId === currentLift) {
      tab.classList.add("next-target");
    }
  });

  // ATTEMPT TABS
  const attemptTabs = document.querySelectorAll(".tab-attempt");
  attemptTabs.forEach((tab) => {
    const attempt = Number(tab.dataset.attempt || "1");
    const enabled = canAccessAttempt(currentLift, attempt);

    tab.classList.toggle("disabled", !enabled);
    tab.classList.remove("next-target");

    if (enabled && attempt === currentAttempt) {
      tab.classList.add("next-target");
    }
  });
}

// Activa un levantamiento + intento (usado por tabs y por la progresión automática)
function activateLiftAttempt(liftId, attempt) {
  if (!canAccessAttempt(liftId, attempt)) return;

  currentLift = liftId;
  currentAttempt = attempt;

  // Actualizar tabs de levantamiento
  const liftTabs = document.querySelectorAll(".tab-lift");
  liftTabs.forEach((tab) => {
    const id = tab.dataset.lift;
    tab.classList.toggle("active", id === currentLift);
  });

  // Actualizar tabs de intento
  const attemptTabs = document.querySelectorAll(".tab-attempt");
  attemptTabs.forEach((tab) => {
    const a = Number(tab.dataset.attempt || "1");
    tab.classList.toggle("active", a === currentAttempt);
  });

  // Actualizar labels
  const liftLabel = LIFTS.find((l) => l.id === currentLift)?.label || currentLift;
  const currentLiftLabel = document.getElementById("currentLiftLabel");
  if (currentLiftLabel) currentLiftLabel.textContent = liftLabel;

  const attemptLabel = document.getElementById("currentAttemptLabel");
  if (attemptLabel) attemptLabel.textContent = `Intento ${currentAttempt}`;

  // Renderizar contenido del intento actual
  renderPhases();
  loadAttemptStatusIntoUI();
  recalcTotals();
  updateCurrentIndicator();
  updateTabsAvailability();

  // Scroll suave hacia la sección técnica
  const indicator = document.querySelector(".current-lift-indicator");
  if (indicator) {
    indicator.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
}

// Progresión automática: Arranque 1→2→3→Envión 1→2→3
function goToNextAttemptInSequence() {
  const progression = [
    { lift: "arranque", attempt: 1 },
    { lift: "arranque", attempt: 2 },
    { lift: "arranque", attempt: 3 },
    { lift: "envion", attempt: 1 },
    { lift: "envion", attempt: 2 },
    { lift: "envion", attempt: 3 },
  ];

  const idx = progression.findIndex(
    (p) => p.lift === currentLift && p.attempt === currentAttempt
  );
  if (idx === -1 || idx === progression.length - 1) return;

  const next = progression[idx + 1];
  if (!canAccessAttempt(next.lift, next.attempt)) return;

  activateLiftAttempt(next.lift, next.attempt);
}

// -------------------------
// TABS – MANEJO DE CLICS
// -------------------------

function setupTabs() {
  const liftTabs = document.querySelectorAll(".tab-lift");
  liftTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("disabled")) return;
      const liftId = tab.dataset.lift;
      if (!liftId) return;

      // Al cambiar de levantamiento, abrimos el intento 1 de ese levantamiento
      activateLiftAttempt(liftId, 1);
    });
  });

  const attemptTabs = document.querySelectorAll(".tab-attempt");
  attemptTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("disabled")) return;
      const attempt = Number(tab.dataset.attempt || "1");
      activateLiftAttempt(currentLift, attempt);
    });
  });
}

// -------------------------
// RESUMEN FINAL Y BOTONES
// -------------------------

function updateFinalSummary(totalOlimpico) {
  const resAtleta = document.getElementById("resAtleta");
  const resInstitucion = document.getElementById("resInstitucion");
  const resEntrenador = document.getElementById("resEntrenador");
  const resJuez = document.getElementById("resJuez");
  const resComp = document.getElementById("resCompetencia");
  const resFecha = document.getElementById("resFecha");
  const resTotal = document.getElementById("resTotalOlimpico");

  const atleta = getAtletaById(athleteData.id);
  const inst = getInstitucionById(athleteData.institucionId);
  const ent = getEntrenadorById(athleteData.entrenadorId);
  const juez = getJuezById(athleteData.juezId);

  if (resAtleta) resAtleta.textContent = atleta ? atleta.nombre : "-";
  if (resInstitucion) resInstitucion.textContent = inst ? inst.nombre : "-";
  if (resEntrenador) resEntrenador.textContent = ent ? ent.nombre : "-";
  if (resJuez) resJuez.textContent = juez ? juez.nombre : "-";
  if (resComp) resComp.textContent = athleteData.competition || "-";
  if (resFecha) resFecha.textContent = athleteData.date || "-";
  if (resTotal) resTotal.textContent = totalOlimpico ?? 0;
}

function setupActions() {
  const finalizarBtn = document.getElementById("finalizarBtn");
  if (finalizarBtn) {
    finalizarBtn.addEventListener("click", () => {
      const totals = recalcTotals();
      updateFinalSummary(totals.totalOlimpico);
      alert(
        `Total Olímpico: ${totals.totalOlimpico} puntos\n` +
          `(mejor Arranque válido + mejor Envión válido; intentos nulos ignorados)`
      );
    });
  }

  const printBtn = document.getElementById("printBtn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  const exportBtn = document.getElementById("exportJson");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const { totalsByLiftAttempt, bestA, bestE, totalOlimpico } =
        recalcTotals();
      const attemptsData = [];

      LIFTS.forEach((lift) => {
        for (let a = 1; a <= ATTEMPTS; a++) {
          const selections = [];
          const attemptState = state[lift.id]?.[a] || {};

          Object.keys(attemptState).forEach((phaseId) => {
            const groupsObj = attemptState[phaseId] || {};
            Object.keys(groupsObj).forEach((groupId) => {
              const itemsObj = groupsObj[groupId] || {};
              Object.keys(itemsObj).forEach((itemId) => {
                if (!itemsObj[itemId]) return;
                selections.push({
                  phase: phaseId,
                  group: groupId,
                  item: itemId,
                  value: getItemValue(phaseId, groupId, itemId) || 0,
                });
              });
            });
          });

          const raw = totalsByLiftAttempt[lift.id][a] || 0;
          const st = getAttemptStatus(lift.id, a);

          attemptsData.push({
            lift: lift.id,
            attempt: a,
            totalTecnico: raw,
            intentoValido: !!st.valido,
            intentoNulo: !!st.nulo,
            totalContabilizado: st.nulo ? 0 : raw,
            selections,
          });
        }
      });

      const atleta = getAtletaById(athleteData.id);
      const inst = getInstitucionById(athleteData.institucionId);
      const ent = getEntrenadorById(athleteData.entrenadorId);
      const juez = getJuezById(athleteData.juezId);

      const result = {
        athlete: {
          ...athleteData,
          nombre: atleta ? atleta.nombre : athleteData.name,
          institucionNombre: inst ? inst.nombre : "",
          entrenadorNombre: ent ? ent.nombre : "",
          juezNombre: juez ? juez.nombre : "",
        },
        bestArranque: bestA,
        bestEnvion: bestE,
        totalOlimpico,
        attempts: attemptsData,
      };

      const output = document.getElementById("output");
      if (output) {
        output.value = JSON.stringify(result, null, 2);
      }

      updateFinalSummary(totalOlimpico);
    });
  }
}

// -------------------------
// INICIALIZACIÓN
// -------------------------

document.addEventListener("DOMContentLoaded", () => {
  // Cargar datos desde datos.html
  instituciones = loadArray(STORAGE_KEYS.instituciones);
  atletas = loadArray(STORAGE_KEYS.atletas);
  entrenadores = loadArray(STORAGE_KEYS.entrenadores);
  jueces = loadArray(STORAGE_KEYS.jueces);

  populateSelectorsFromStorage();
  setupAthleteForm();
  setupHeaderLockButton();

  setupAttemptStatusUI();
  setupTabs();
  setupActions();

  // Iniciar en Arranque intento 1
  activateLiftAttempt("arranque", 1);
});
