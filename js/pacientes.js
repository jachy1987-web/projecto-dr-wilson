const API = window.DOCTOR_WILSON_API;
const $ = id => document.getElementById(id);
let mascotas = [], especies = [], razas = [], propietarios = [];

document.addEventListener("DOMContentLoaded", async () => {
  $("formMascota")?.addEventListener("submit", guardar);

  const btnLimpiar = $("btnLimpiar") || $("btnLimpiarMascota");
  if (btnLimpiar) btnLimpiar.onclick = limpiar;

  const btnCancelar = $("btnCancelar");
  if (btnCancelar) btnCancelar.onclick = limpiar;

  $("btnActualizar")?.addEventListener("click", cargar);
  $("btnLimpiarFiltro")?.addEventListener("click", () => {
    if ($("buscar")) $("buscar").value = "";
    render();
  });
  $("buscar")?.addEventListener("input", render);
  $("id_especie")?.addEventListener("change", () => cargarRazas($("id_especie").value));

  if ($("fecha_nacimiento")) {
    $("fecha_nacimiento").max = new Date().toISOString().slice(0, 10);
  }

  await cargarCatalogos();
  preseleccionarPropietarioDesdeUrl();
  await cargar();
});

function preseleccionarPropietarioDesdeUrl() {
  const selectProp = $("id_propietario");
  if (!selectProp) return;

  const idPropietario = obtenerIdPropietarioUrl();
  if (idPropietario) {
    selectProp.value = idPropietario;
  }
}

async function json(url, opt) {
  const r = await fetch(url, opt);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.mensaje || "No fue posible completar la operación.");
  return d;
}

async function cargarCatalogos() {
  try {
    [especies, razas, propietarios] = await Promise.all([
      json(`${API}/especies`),
      json(`${API}/razas`),
      json(`${API}/propietarios`)
    ]);

    if ($("id_especie")) {
      $("id_especie").innerHTML =
        '<option value="">Seleccione una especie</option>' +
        especies.map(x => `<option value="${x.id_especie}">${esc(x.nombre)}</option>`).join("");
    }

    // AQUÍ VA EL BLOQUE DEL PASO 4:
    if ($("id_propietario")) {
      const propActivo = resolverPropietarioActivo();

      if (propActivo) {
        const etiqueta = propActivo.documento
          ? `${propActivo.nombre}${propActivo.apellido ? " " + propActivo.apellido : ""} — ${propActivo.documento}`
          : `${propActivo.nombre}${propActivo.apellido ? " " + propActivo.apellido : ""}`;

        $("id_propietario").innerHTML =
          `<option value="${esc(propActivo.id_propietario)}" selected>${esc(etiqueta)}</option>`;
        $("id_propietario").value = String(propActivo.id_propietario);
        $("id_propietario").disabled = true;
      } else {
        $("id_propietario").disabled = false;
        $("id_propietario").innerHTML =
          '<option value="">Seleccione un propietario</option>' +
          propietarios
            .map(
              x =>
                `<option value="${x.id_propietario}">${esc(x.nombre + " " + x.apellido)} — ${esc(x.documento)}</option>`
            )
            .join("");
      }
    }

    cargarRazas("");
  } catch (e) {
    mostrar(e.message, "error");
  }
}
function cargarRazas(idEspecie, selected = "") {
  if (!$("id_raza")) return;
  const lista = razas.filter(x => !idEspecie || String(x.id_especie) === String(idEspecie));
  $("id_raza").innerHTML =
    '<option value="">Sin especificar</option>' +
    lista
      .map(
        x =>
          `<option value="${x.id_raza}" ${String(x.id_raza) === String(selected) ? "selected" : ""}>${esc(x.nombre)}</option>`
      )
      .join("");
}

async function cargar() {
  try {
    const propActivo = resolverPropietarioActivo();
    const idPropietario = propActivo?.id_propietario || obtenerIdPropietarioUrl();

    const params = new URLSearchParams();
    if (idPropietario) {
      params.set("id_propietario", idPropietario);
    }

    const query = params.toString();
    const url = query ? `${API}/mascotas?${query}` : `${API}/mascotas`;

    mascotas = await json(url);
    render();
  } catch (e) {
    if ($("tablaMascotas")) {
      $("tablaMascotas").innerHTML = `<tr><td colspan="7" class="error-tabla">${esc(e.message)}</td></tr>`;
    }
  }
}

function render() {
  if (!$("tablaMascotas")) return;
  const q = ($("buscar")?.value || "").trim().toLowerCase();
  const lista = mascotas.filter(x =>
    [x.nombre, x.especie, x.raza, x.propietario].join(" ").toLowerCase().includes(q)
  );

  $("tablaMascotas").innerHTML = lista.length
    ? lista
        .map(
          x =>
            `<tr><td>${x.id_mascota}</td><td><strong>${esc(x.nombre)}</strong></td><td>${esc(x.sexo)}</td><td>${esc(x.especie)}</td><td>${esc(x.raza || "-")}</td><td>${esc(x.propietario)}</td><td><div class="acciones"><button class="btn-accion btn-editar" onclick="editar(${x.id_mascota})">✏️</button><button class="btn-accion btn-eliminar" onclick="eliminar(${x.id_mascota})">🗑️</button></div></td></tr>`
        )
        .join("")
    : '<tr><td colspan="7" class="vacio">No se encontraron mascotas.</td></tr>';
}

async function guardar(e) {
  e.preventDefault();
  if (
    !$("nombre")?.value.trim() ||
    !$("sexo")?.value ||
    !$("id_especie")?.value ||
    !$("id_propietario")?.value
  ) {
    return mostrar("Complete los campos obligatorios.", "error");
  }

  const payload = {
    nombre: $("nombre").value.trim(),
    sexo: $("sexo").value,
    fecha_nacimiento: $("fecha_nacimiento")?.value || null,
    color: $("color")?.value.trim() || null,
    id_especie: Number($("id_especie").value),
    id_raza: $("id_raza")?.value ? Number($("id_raza").value) : null,
    id_propietario: Number($("id_propietario").value)
  };

  const edit = Boolean($("id_mascota")?.value);

  try {
    const d = await json(edit ? `${API}/mascotas/${$("id_mascota").value}` : `${API}/mascotas`, {
      method: edit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    mostrar(d.mensaje || "Mascota guardada correctamente.", "exito");
    limpiar();
    await cargar();
  } catch (e) {
    mostrar(e.message, "error");
  }
}

window.editar = id => {
  const x = mascotas.find(m => Number(m.id_mascota) === Number(id));
  if (!x) return;
  if ($("id_mascota")) $("id_mascota").value = x.id_mascota;
  if ($("nombre")) $("nombre").value = x.nombre || "";
  if ($("sexo")) $("sexo").value = x.sexo || "";
  if ($("fecha_nacimiento")) {
    $("fecha_nacimiento").value = x.fecha_nacimiento ? String(x.fecha_nacimiento).slice(0, 10) : "";
  }
  if ($("color")) $("color").value = x.color || "";
  if ($("id_especie")) $("id_especie").value = x.id_especie || "";
  cargarRazas(x.id_especie, x.id_raza);
  if ($("id_propietario")) $("id_propietario").value = x.id_propietario || "";
  if ($("titulo-formulario")) $("titulo-formulario").textContent = "Editar mascota";
  const btnGuardar = $("btnGuardar") || $("btnGuardarMascota");
  if (btnGuardar) btnGuardar.textContent = "💾 Guardar cambios";
  if ($("btnCancelar")) $("btnCancelar").hidden = false;
  scrollTo({ top: 0, behavior: "smooth" });
};

window.eliminar = async id => {
  const x = mascotas.find(m => Number(m.id_mascota) === Number(id));
  if (!x || !confirm(`¿Eliminar a ${x.nombre}?`)) return;
  try {
    await json(`${API}/mascotas/${id}`, { method: "DELETE" });
    await cargar();
  } catch (e) {
    alert(e.message);
  }
};

function limpiar() {
  $("formMascota")?.reset();
  if ($("id_mascota")) $("id_mascota").value = "";
  cargarRazas("");
  preseleccionarPropietarioDesdeUrl();
  if ($("titulo-formulario")) $("titulo-formulario").textContent = "Registrar mascota";
  const btnGuardar = $("btnGuardar") || $("btnGuardarMascota");
  if (btnGuardar) btnGuardar.textContent = "💾 Guardar mascota";
  if ($("btnCancelar")) $("btnCancelar").hidden = true;
}

function mostrar(t, tipo) {
  const m = $("mensajeFormulario");
  if (!m) return;
  m.textContent = t;
  m.className = `mensaje-formulario ${tipo}`;
}

function esc(v) {
  return String(v ?? "").replace(
    /[&<>'"]/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c])
  );
}

function obtenerIdPropietarioUrl() {
  const params = new URLSearchParams(window.location.search);
  const idPropietario = params.get("id_propietario");
  const documento = params.get("documento");

  if (idPropietario) {
    return String(idPropietario).trim();
  }

  if (documento) {
    const encontrado = propietarios.find(
      p => String(p.documento || "").trim() === String(documento).trim()
    );
    if (encontrado) {
      return String(encontrado.id_propietario);
    }
  }

  return "";
}

function obtenerUsuarioSesion() {
  const claves = [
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
    } catch (_) {
      // Si no es JSON, continuamos buscando
    }
  }

  return null;
}

function esUsuarioCliente(usuario) {
  if (!usuario) return false;

  const rol = String(
    usuario.rol || usuario.nombre_rol || usuario.tipo_usuario || usuario.tipo || ""
  )
    .trim()
    .toLowerCase();

  return (
    rol.includes("cliente") ||
    rol.includes("propietario") ||
    Number(usuario.id_rol) === 4 ||
    Number(usuario.rol_id) === 4
  );
}

function resolverPropietarioActivo() {
  const params = new URLSearchParams(window.location.search);
  const idUrl = params.get("id_propietario");
  const docUrl = params.get("documento");
  const usuario = obtenerUsuarioSesion();
  const esCliente = esUsuarioCliente(usuario);

  // Si no hay cliente en sesión ni datos en la URL, devolvemos null (modo administrador/personal)
  if (!esCliente && !idUrl && !docUrl) {
    return null;
  }

  const idCandidato = idUrl || usuario?.id_propietario || usuario?.idPropietario;
  const docCandidato = docUrl || usuario?.documento || usuario?.numero_documento;
  const correoCandidato = usuario?.correo || usuario?.email;

  if (idCandidato) {
    const encontrado = propietarios.find(
      p => String(p.id_propietario) === String(idCandidato).trim()
    );
    if (encontrado) return encontrado;
  }

  if (docCandidato) {
    const encontrado = propietarios.find(
      p => String(p.documento || "").trim() === String(docCandidato).trim()
    );
    if (encontrado) return encontrado;
  }

  if (correoCandidato) {
    const encontrado = propietarios.find(
      p =>
        String(p.correo || "").trim().toLowerCase() ===
        String(correoCandidato).trim().toLowerCase()
    );
    if (encontrado) return encontrado;
  }

  if (esCliente && idCandidato) {
    const nombreCompleto =
      [usuario?.nombre, usuario?.apellido].filter(Boolean).join(" ") || "Cliente";
    return {
      id_propietario: idCandidato,
      nombre: nombreCompleto,
      apellido: "",
      documento: docCandidato || ""
    };
  }

  return null;
}