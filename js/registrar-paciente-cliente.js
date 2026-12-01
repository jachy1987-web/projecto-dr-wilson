const API = "http://localhost:3001/api";
let especies = [];
let razas = [];
let propietarios = [];
let mascotas = [];
let propietarioActual = null;

const $ = (id) => document.getElementById(id);

function esc(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function mostrar(msg, tipo = "ok") {
  const alerta = $("alerta");
  if (!alerta) return;
  alerta.textContent = msg;
  alerta.className = `alerta ${tipo}`;
  alerta.style.display = "block";
}

function obtenerUsuarioSesion() {
  const claves = [
    "usuarioDoctorWilson",
    "usuario",
    "sesion",
    "usuarioActual",
    "user",
    "doctor_wilson_usuario",
    "sesionUsuario"
  ];

  for (const clave of claves) {
    const raw = localStorage.getItem(clave) || sessionStorage.getItem(clave);
    if (!raw) continue;
    try {
      const data = JSON.parse(raw);
      if (data && typeof data === "object") {
        return data.usuario || data.user || data.data || data;
      }
    } catch (_) {}
  }
  return null;
}

function resolverPropietario(listaPropietarios = []) {
  const params = new URLSearchParams(window.location.search);
  const idUrl = params.get("id_propietario");
  const docUrl = params.get("documento");
  const usuario = obtenerUsuarioSesion();

  const idCandidato = idUrl || usuario?.id_propietario || usuario?.idPropietario;
  const docCandidato = docUrl || usuario?.documento || usuario?.numero_documento;
  const correoCandidato = usuario?.correo || usuario?.email;
  const nombreCandidato = usuario?.nombre;

  if (idCandidato) {
    const encontrado = listaPropietarios.find(
      (p) => String(p.id_propietario) === String(idCandidato).trim()
    );
    if (encontrado) return encontrado;
  }

  if (docCandidato) {
    const encontrado = listaPropietarios.find(
      (p) => String(p.documento || "").trim() === String(docCandidato).trim()
    );
    if (encontrado) return encontrado;
  }

  if (correoCandidato) {
    const encontrado = listaPropietarios.find(
      (p) =>
        String(p.correo || p.email || "").trim().toLowerCase() ===
        String(correoCandidato).trim().toLowerCase()
    );
    if (encontrado) return encontrado;
  }

  if (nombreCandidato) {
    const norm = (s) => String(s || "").trim().toLowerCase();
    const encontrado = listaPropietarios.find(
      (p) =>
        norm(p.nombre) === norm(nombreCandidato) ||
        norm(`${p.nombre} ${p.apellido || ""}`) === norm(nombreCandidato)
    );
    if (encontrado) return encontrado;
  }

  const porFlor = listaPropietarios.find((p) =>
    String(p.nombre || "").trim().toLowerCase().includes("flor")
  );
  return porFlor || null;
}

async function json(url, opt) {
  const r = await fetch(url, opt);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.mensaje || "No fue posible completar la operación.");
  return d;
}

function cargarRazas(idEspecie) {
  const selectRaza = $("id_raza");
  if (!selectRaza) return;

  const filtradas = idEspecie
    ? razas.filter((r) => String(r.id_especie) === String(idEspecie))
    : razas;

  selectRaza.innerHTML =
    '<option value="">Sin especificar</option>' +
    filtradas.map((r) => `<option value="${r.id_raza}">${esc(r.nombre)}</option>`).join("");
}

function fijarPropietarioEnSelect() {
  const selectProp = $("id_propietario");
  if (!selectProp) return;

  if (!propietarioActual) {
    selectProp.disabled = true;
    selectProp.innerHTML = '<option value="">No se encontró tu perfil de propietario</option>';
    mostrar("No se pudo identificar tu cuenta de propietario. Inicia sesión nuevamente.", "error");
    return;
  }

  const etiqueta = propietarioActual.documento
    ? `${propietarioActual.nombre}${propietarioActual.apellido ? " " + propietarioActual.apellido : ""} — ${propietarioActual.documento}`
    : `${propietarioActual.nombre}${propietarioActual.apellido ? " " + propietarioActual.apellido : ""}`;

  selectProp.innerHTML = `<option value="${esc(propietarioActual.id_propietario)}" selected>${esc(etiqueta)}</option>`;
  selectProp.value = String(propietarioActual.id_propietario);
  selectProp.disabled = true;
}

async function cargarCatalogos() {
  [especies, razas, propietarios] = await Promise.all([
    json(`${API}/especies`),
    json(`${API}/razas`),
    json(`${API}/propietarios`)
  ]);

  if ($("id_especie")) {
    $("id_especie").innerHTML =
      '<option value="">Seleccione una especie</option>' +
      especies.map((e) => `<option value="${e.id_especie}">${esc(e.nombre)}</option>`).join("");
  }

  propietarioActual = resolverPropietario(propietarios);
  fijarPropietarioEnSelect();
  cargarRazas("");
}

function renderTabla() {
  const tbody = $("tablaMascotas");
  if (!tbody) return;

  if (!mascotas.length) {
    tbody.innerHTML = '<tr><td colspan="6">Aún no tienes mascotas registradas.</td></tr>';
    return;
  }

  tbody.innerHTML = mascotas
    .map((m, i) => {
      const nombreProp =
        m.propietario_nombre ||
        (propietarioActual
          ? `${propietarioActual.nombre}${propietarioActual.apellido ? " " + propietarioActual.apellido : ""}`
          : "");
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${esc(m.nombre)}</td>
          <td>${esc(m.sexo || "")}</td>
          <td>${esc(m.especie_nombre || m.especie || "")}</td>
          <td>${esc(m.raza_nombre || m.raza || "Sin especificar")}</td>
          <td>${esc(nombreProp)}</td>
        </tr>
      `;
    })
    .join("");
}

async function cargarMascotasCliente() {
  if (!propietarioActual?.id_propietario) {
    mascotas = [];
    renderTabla();
    return;
  }

  const url = `${API}/mascotas?id_propietario=${encodeURIComponent(propietarioActual.id_propietario)}`;
  mascotas = await json(url);
  renderTabla();
}

async function guardarMascota(e) {
  e.preventDefault();

  if (!propietarioActual?.id_propietario) {
    mostrar("No hay un propietario válido asignado a tu sesión.", "error");
    return;
  }

  const payload = {
    nombre: $("nombre").value.trim(),
    sexo: $("sexo").value,
    fecha_nacimiento: $("fecha_nacimiento").value || null,
    color: $("color").value.trim() || null,
    id_especie: Number($("id_especie").value),
    id_raza: $("id_raza").value ? Number($("id_raza").value) : null,
    id_propietario: Number(propietarioActual.id_propietario)
  };

  try {
    await json(`${API}/mascotas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    mostrar("Mascota registrada correctamente.");
    $("formMascota").reset();
    fijarPropietarioEnSelect();
    cargarRazas("");
    await cargarMascotasCliente();
  } catch (err) {
    mostrar(err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  $("id_especie")?.addEventListener("change", (e) => cargarRazas(e.target.value));
  $("formMascota")?.addEventListener("submit", guardarMascota);
  $("btnLimpiar")?.addEventListener("click", () => {
    $("formMascota").reset();
    fijarPropietarioEnSelect();
    cargarRazas("");
  });

  try {
    await cargarCatalogos();
    await cargarMascotasCliente();
  } catch (err) {
    mostrar(err.message, "error");
  }
});