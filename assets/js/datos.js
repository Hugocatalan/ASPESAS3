// ============================================
// DATOS – INSTITUCIONES, ATLETAS, ENTRENADORES, JUECES
// ============================================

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

// -------------------------
// Helpers de almacenamiento
// -------------------------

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

function saveArray(key, arr) {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch (e) {
    console.error("Error al guardar", key, e);
  }
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

function getInstitucionNombreById(id) {
  if (!id) return "";
  const inst = instituciones.find(i => i.id === id);
  return inst ? inst.nombre : "";
}

// -------------------------
// Render de selects institución
// -------------------------

function renderInstitucionSelects() {
  const selects = document.querySelectorAll(".select-institucion");

  selects.forEach(select => {
    const currentValue = select.value; // intentar conservar selección

    select.innerHTML = "";

    const optPlaceholder = document.createElement("option");
    optPlaceholder.value = "";
    optPlaceholder.textContent = "(Seleccionar institución)";
    select.appendChild(optPlaceholder);

    instituciones.forEach(inst => {
      const opt = document.createElement("option");
      opt.value = inst.id;
      opt.textContent = inst.sigla
        ? `${inst.sigla} – ${inst.nombre}`
        : inst.nombre;
      select.appendChild(opt);
    });

    if (currentValue && instituciones.some(i => i.id === currentValue)) {
      select.value = currentValue;
    }
  });
}

// -------------------------
// Render de tablas
// -------------------------

function renderTablaInstituciones() {
  const tbody = document.querySelector("#tablaInstituciones tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  instituciones.forEach(inst => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = inst.nombre;
    const tdSigla = document.createElement("td");
    tdSigla.textContent = inst.sigla || "";
    const tdCiudad = document.createElement("td");
    tdCiudad.textContent = inst.ciudad || "";
    const tdContacto = document.createElement("td");
    tdContacto.textContent = inst.contacto || "";

    tr.appendChild(tdNombre);
    tr.appendChild(tdSigla);
    tr.appendChild(tdCiudad);
    tr.appendChild(tdContacto);

    tbody.appendChild(tr);
  });
}

function renderTablaAtletas() {
  const tbody = document.querySelector("#tablaAtletas tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  atletas.forEach(at => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = at.nombre;

    const tdDoc = document.createElement("td");
    tdDoc.textContent = at.documento || "";

    const tdCat = document.createElement("td");
    tdCat.textContent = at.categoria || "";

    const tdPeso = document.createElement("td");
    tdPeso.textContent = at.pesoCorporal || "";

    const tdInst = document.createElement("td");
    tdInst.textContent = getInstitucionNombreById(at.institucionId) || "";

    const tdObs = document.createElement("td");
    tdObs.textContent = at.observaciones || "";

    tr.appendChild(tdNombre);
    tr.appendChild(tdDoc);
    tr.appendChild(tdCat);
    tr.appendChild(tdPeso);
    tr.appendChild(tdInst);
    tr.appendChild(tdObs);

    tbody.appendChild(tr);
  });
}

function renderTablaEntrenadores() {
  const tbody = document.querySelector("#tablaEntrenadores tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  entrenadores.forEach(ent => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = ent.nombre;

    const tdInst = document.createElement("td");
    tdInst.textContent = getInstitucionNombreById(ent.institucionId) || "";

    const tdContacto = document.createElement("td");
    tdContacto.textContent = ent.contacto || "";

    tr.appendChild(tdNombre);
    tr.appendChild(tdInst);
    tr.appendChild(tdContacto);

    tbody.appendChild(tr);
  });
}

function renderTablaJueces() {
  const tbody = document.querySelector("#tablaJueces tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  jueces.forEach(j => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = j.nombre;

    const tdNivel = document.createElement("td");
    tdNivel.textContent = j.nivel || "";

    const tdContacto = document.createElement("td");
    tdContacto.textContent = j.contacto || "";

    tr.appendChild(tdNombre);
    tr.appendChild(tdNivel);
    tr.appendChild(tdContacto);

    tbody.appendChild(tr);
  });
}

// -------------------------
// Setup de formularios
// -------------------------

function setupFormInstitucion() {
  const form = document.getElementById("formInstitucion");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();

    const nombre = document.getElementById("institucionNombre")?.value.trim();
    const sigla = document.getElementById("institucionSigla")?.value.trim();
    const ciudad = document.getElementById("institucionCiudad")?.value.trim();
    const contacto = document.getElementById("institucionContacto")?.value.trim();

    if (!nombre) {
      alert("El nombre de la institución es obligatorio.");
      return;
    }

    const inst = {
      id: generateId("inst"),
      nombre,
      sigla,
      ciudad,
      contacto
    };

    instituciones.push(inst);
    saveArray(STORAGE_KEYS.instituciones, instituciones);
    renderTablaInstituciones();
    renderInstitucionSelects();
    form.reset();
  });
}

function setupFormAtleta() {
  const form = document.getElementById("formAtleta");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();

    const nombre = document.getElementById("atletaNombre")?.value.trim();
    const documento = document.getElementById("atletaDocumento")?.value.trim();
    const categoria = document.getElementById("atletaCategoria")?.value.trim();
    const pesoCorporal = document.getElementById("atletaPesoCorporal")?.value.trim();
    const institucionId = document.getElementById("atletaInstitucionSelect")?.value || "";
    const observaciones = document.getElementById("atletaObservaciones")?.value.trim();

    if (!nombre) {
      alert("El nombre del atleta es obligatorio.");
      return;
    }

    const atleta = {
      id: generateId("atl"),
      nombre,
      documento,
      categoria,
      pesoCorporal,
      institucionId: institucionId || "",
      observaciones
    };

    atletas.push(atleta);
    saveArray(STORAGE_KEYS.atletas, atletas);
    renderTablaAtletas();
    form.reset();
  });
}

function setupFormEntrenador() {
  const form = document.getElementById("formEntrenador");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();

    const nombre = document.getElementById("entrenadorNombre")?.value.trim();
    const institucionId = document.getElementById("entrenadorInstitucionSelect")?.value || "";
    const contacto = document.getElementById("entrenadorContacto")?.value.trim();

    if (!nombre) {
      alert("El nombre del entrenador es obligatorio.");
      return;
    }

    const ent = {
      id: generateId("ent"),
      nombre,
      institucionId: institucionId || "",
      contacto
    };

    entrenadores.push(ent);
    saveArray(STORAGE_KEYS.entrenadores, entrenadores);
    renderTablaEntrenadores();
    form.reset();
  });
}

function setupFormJuez() {
  const form = document.getElementById("formJuez");
  if (!form) return;

  form.addEventListener("submit", e => {
    e.preventDefault();

    const nombre = document.getElementById("juezNombre")?.value.trim();
    const nivel = document.getElementById("juezNivel")?.value.trim();
    const contacto = document.getElementById("juezContacto")?.value.trim();

    if (!nombre) {
      alert("El nombre del juez es obligatorio.");
      return;
    }

    const juez = {
      id: generateId("jz"),
      nombre,
      nivel,
      contacto
    };

    jueces.push(juez);
    saveArray(STORAGE_KEYS.jueces, jueces);
    renderTablaJueces();
    form.reset();
  });
}

// -------------------------
// INICIALIZACIÓN
// -------------------------

document.addEventListener("DOMContentLoaded", () => {
  instituciones = loadArray(STORAGE_KEYS.instituciones);
  atletas = loadArray(STORAGE_KEYS.atletas);
  entrenadores = loadArray(STORAGE_KEYS.entrenadores);
  jueces = loadArray(STORAGE_KEYS.jueces);

  renderInstitucionSelects();
  renderTablaInstituciones();
  renderTablaAtletas();
  renderTablaEntrenadores();
  renderTablaJueces();

  setupFormInstitucion();
  setupFormAtleta();
  setupFormEntrenador();
  setupFormJuez();
});
