const API = window.DOCTOR_WILSON_API;
const $ = id => document.getElementById(id);
let propietarios = [];

document.addEventListener("DOMContentLoaded", () => {
  cargar();

  $("formPropietario")?.addEventListener("submit", guardar);
  $("btnLimpiar")?.addEventListener("click", limpiar);

  const btnCancelar = $("btnCancelar");
  if (btnCancelar) btnCancelar.onclick = limpiar;

  $("btnActualizar")?.addEventListener("click", cargar);
  $("buscar")?.addEventListener("input", render);
  $("btnLimpiarFiltro")?.addEventListener("click", () => {
    if ($("buscar")) $("buscar").value = "";
    render();
  });
});

async function req(url, opt) {
  const r = await fetch(url, opt);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.mensaje || "No fue posible completar la operación.");
  return d;
}

async function cargar() {
  try {
    propietarios = await req(`${API}/propietarios`);
    render();
  } catch (e) {
    if ($("tablaPropietarios")) {
      $("tablaPropietarios").innerHTML = `<tr><td colspan="7" class="error-tabla">${esc(e.message)}</td></tr>`;
    }
  }
}

function render() {
  if (!$("tablaPropietarios")) return;
  const q = ($("buscar")?.value || "").trim().toLowerCase();
  const a = propietarios.filter(x =>
    [x.nombre, x.apellido, x.documento, x.telefono, x.correo, x.direccion]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );

  $("tablaPropietarios").innerHTML = a.length
    ? a
        .map(
          x => `<tr>
            <td>${x.id_propietario}</td>
            <td><strong>${esc(x.nombre + " " + x.apellido)}</strong></td>
            <td>${esc(x.documento)}</td>
            <td>${esc(x.telefono)}</td>
            <td>${esc(x.correo || "-")}</td>
            <td>${esc(x.direccion || "-")}</td>
            <td>
              <div class="acciones">
                <button class="btn-accion btn-editar" onclick="editar(${x.id_propietario})">✏️</button>
                <button class="btn-accion btn-eliminar" onclick="eliminar(${x.id_propietario})">🗑️</button>
              </div>
            </td>
          </tr>`
        )
        .join("")
    : '<tr><td colspan="7" class="vacio">No se encontraron propietarios.</td></tr>';
}

async function guardar(e) {
  e.preventDefault();

  const idEditado = $("id_propietario")?.value.trim() || "";
  const nombre = $("nombre")?.value.trim() || "";
  const apellido = $("apellido")?.value.trim() || "";
  const documento = $("documento")?.value.trim() || "";
  const telefono = $("telefono")?.value.trim() || "";
  const correo = $("correo")?.value.trim() || null;
  const direccion = $("direccion")?.value.trim() || null;

  if (!nombre || !apellido || !documento || !telefono) {
    return mostrar("Nombre, apellido, documento y teléfono son obligatorios.", "error");
  }

  const p = {
    nombre,
    apellido,
    documento,
    telefono,
    correo,
    direccion
  };

  const edit = Boolean(idEditado);

  try {
    const d = await req(
      edit ? `${API}/propietarios/${idEditado}` : `${API}/propietarios`,
      {
        method: edit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p)
      }
    );

    mostrar(d.mensaje || "Propietario guardado correctamente.", "exito");
    await cargar();

    let idFinal =
      idEditado ||
      d?.id_propietario ||
      d?.insertId ||
      d?.id ||
      d?.data?.id_propietario ||
      "";

    if (!idFinal) {
      const encontrado = propietarios.find(
        item => String(item.documento || "").trim() === documento
      );
      if (encontrado) idFinal = encontrado.id_propietario;
    }

    const params = new URLSearchParams({
      ...(idFinal ? { id_propietario: idFinal } : {}),
      documento
    });

    limpiar();

    setTimeout(() => {
      window.location.href = `pacientes.html?${params.toString()}`;
    }, 300);
  } catch (e) {
    mostrar(e.message, "error");
  }
}

window.editar = id => {
  const x = propietarios.find(p => Number(p.id_propietario) === Number(id));
  if (!x) return;

  if ($("id_propietario")) $("id_propietario").value = x.id_propietario;
  if ($("nombre")) $("nombre").value = x.nombre || "";
  if ($("apellido")) $("apellido").value = x.apellido || "";
  if ($("documento")) $("documento").value = x.documento || "";
  if ($("telefono")) $("telefono").value = x.telefono || "";
  if ($("correo")) $("correo").value = x.correo || "";
  if ($("direccion")) $("direccion").value = x.direccion || "";
  if ($("titulo-formulario")) $("titulo-formulario").textContent = "Editar propietario";
  if ($("btnGuardar")) $("btnGuardar").textContent = "💾 Guardar cambios";
  if ($("btnCancelar")) $("btnCancelar").hidden = false;

  scrollTo({ top: 0, behavior: "smooth" });
};

window.eliminar = async id => {
  const x = propietarios.find(p => Number(p.id_propietario) === Number(id));
  if (!x || !confirm(`¿Eliminar a ${x.nombre} ${x.apellido}?`)) return;

  try {
    await req(`${API}/propietarios/${id}`, { method: "DELETE" });
    await cargar();
  } catch (e) {
    alert(e.message);
  }
};

function limpiar() {
  $("formPropietario")?.reset();
  if ($("id_propietario")) $("id_propietario").value = "";
  if ($("titulo-formulario")) $("titulo-formulario").textContent = "Registrar propietario";
  if ($("btnGuardar")) $("btnGuardar").textContent = "💾 Guardar propietario";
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