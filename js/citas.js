const API = window.DOCTOR_WILSON_API || "http://localhost:3001/api";
const $ = id => document.getElementById(id);

const HORARIOS_BASE = [
    "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
    "11:00", "11:30", "14:00", "14:30", "15:00", "15:30",
    "16:00", "16:30", "17:00"
];

const form = $("form-cita");
const formulario = $("formulario-cita");
const tabla = $("tabla-citas");

const buscarIdentificacionInput = $("buscar-identificacion");
const resultadoIdentificacion = $("resultado-identificacion");
const mascotaSelect = $("mascota_id");
const usuarioSelect = $("veterinario_id");
const idInput = $("cita-id");
const fechaInput = $("fecha");
const horaInput = $("hora");
const motivoInput = $("motivo");
const observacionesInput = $("observaciones");
const estadoInput = $("estado");

const buscador = $("buscador");
const filtroEstado = $("filtro-estado");
const filtroFecha = $("filtro-fecha");
const mensajeTabla = $("mensaje-tabla");
const resultadoFiltro = $("resultado-filtro");
const modal = $("modal-detalle");

let citas = [];
let mascotas = [];
let usuarios = [];
let horasOcupadasActuales = [];
let mesCalendario = new Date().getMonth();
let anioCalendario = new Date().getFullYear();

function hoy() {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, "0");
    const dia = String(ahora.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
}

function escapeHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function mostrarMensaje(texto, tipo = "info") {
    if (!mensajeTabla) return;
    mensajeTabla.textContent = texto;
    mensajeTabla.className = `mensaje-tabla mensaje-${tipo}`;
    mensajeTabla.hidden = !texto;
}

function formatearTurno(idCita) {
    return `T-${String(Number(idCita) || 0).padStart(3, "0")}`;
}

function extraerTurnoDeObservaciones(obs) {
    if (!obs) return null;
    const match = String(obs).match(/Turno\s+(T-\d+)/i);
    return match ? match[1].toUpperCase() : null;
}

function actualizarResumenFechaHora() {
    const caja = $("resumen-fecha-hora");
    if (!caja) return;

    const f = fechaInput?.value || "";
    const h = horaInput?.value || "";

    if (f && h) {
        caja.textContent = `${f} a las ${h}`;
    } else if (f) {
        caja.textContent = `${f} · Elige una hora`;
    } else {
        caja.textContent = "Sin seleccionar (elige en el calendario)";
    }
}

window.addEventListener("DOMContentLoaded", iniciar);

async function iniciar() {
    configurarEventos();
    await Promise.all([cargarMascotas(), cargarUsuarios()]);
    await cargarCitas();
    renderizarCalendario();
    actualizarResumenFechaHora();
}

function configurarEventos() {
    $("btn-nueva-cita")?.addEventListener("click", abrirFormulario);
    $("btn-cancelar-form")?.addEventListener("click", cerrarFormulario);
    $("btn-limpiar")?.addEventListener("click", () => {
        if (idInput) idInput.value = "";
        if (estadoInput) estadoInput.value = "Programada";
        if (horaInput) horaInput.value = "";
        if (resultadoIdentificacion) resultadoIdentificacion.textContent = "";
        renderizarOpcionesMascotas(mascotas);
        renderizarCalendario();
        renderizarHorasDisponibles();
        actualizarResumenFechaHora();
    });
    $("btn-actualizar")?.addEventListener("click", cargarCitas);

    $("btn-buscar-identificacion")?.addEventListener("click", buscarMascotaPorIdentificacion);
    buscarIdentificacionInput?.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            buscarMascotaPorIdentificacion();
        }
    });

    form?.addEventListener("submit", guardarCita);

    buscador?.addEventListener("input", aplicarFiltros);
    filtroEstado?.addEventListener("change", aplicarFiltros);
    filtroFecha?.addEventListener("change", aplicarFiltros);
    $("btn-limpiar-filtros")?.addEventListener("click", limpiarFiltros);

    usuarioSelect?.addEventListener("change", consultarDisponibilidad);

    $("btn-mes-anterior")?.addEventListener("click", () => {
        mesCalendario--;
        if (mesCalendario < 0) {
            mesCalendario = 11;
            anioCalendario--;
        }
        renderizarCalendario();
    });

    $("btn-mes-siguiente")?.addEventListener("click", () => {
        mesCalendario++;
        if (mesCalendario > 11) {
            mesCalendario = 0;
            anioCalendario++;
        }
        renderizarCalendario();
    });

    $("btn-cerrar-modal")?.addEventListener("click", cerrarModal);
    $("btn-cerrar-modal-footer")?.addEventListener("click", cerrarModal);
    modal?.querySelector(".modal-overlay")?.addEventListener("click", cerrarModal);

    tabla?.addEventListener("click", manejarAccionesTabla);
    tabla?.addEventListener("change", manejarCambioEstadoSelect);
}

function renderizarOpcionesMascotas(lista, idSeleccionar = "") {
    if (!mascotaSelect) return;
    mascotaSelect.innerHTML = `<option value="">Seleccionar mascota</option>`;

    lista.forEach(m => {
        const extraDueno = m.propietario ? ` (${m.propietario})` : "";
        const selected = String(m.id_mascota) === String(idSeleccionar) ? "selected" : "";
        mascotaSelect.insertAdjacentHTML(
            "beforeend",
            `<option value="${m.id_mascota}" ${selected}>${escapeHtml(m.nombre)}${m.raza ? ` - ${escapeHtml(m.raza)}` : ""}${escapeHtml(extraDueno)}</option>`
        );
    });
}

function buscarMascotaPorIdentificacion() {
    const docBuscado = (buscarIdentificacionInput?.value || "").trim().toLowerCase();
    if (!resultadoIdentificacion) return;

    if (!docBuscado) {
        renderizarOpcionesMascotas(mascotas);
        resultadoIdentificacion.textContent = "Mostrando todas las mascotas.";
        return;
    }

    const coincidencias = mascotas.filter(m =>
        String(m.documento_propietario || "").toLowerCase().includes(docBuscado)
    );

    if (coincidencias.length === 0) {
        renderizarOpcionesMascotas(mascotas);
        resultadoIdentificacion.textContent = `No se encontraron mascotas para la identificación "${buscarIdentificacionInput.value.trim()}".`;
        return;
    }

    renderizarOpcionesMascotas(coincidencias, coincidencias[0].id_mascota);
    resultadoIdentificacion.textContent = coincidencias.length === 1
        ? `Cliente encontrado: ${coincidencias[0].propietario || ""} · Mascota seleccionada: ${coincidencias[0].nombre}.`
        : `Se encontraron ${coincidencias.length} mascotas para esa identificación.`;
}

async function cargarMascotas() {
    try {
        const res = await fetch(`${API}/mascotas`);
        if (!res.ok) throw new Error("No se pudieron cargar las mascotas.");
        mascotas = await res.json();
        renderizarOpcionesMascotas(mascotas);
    } catch (err) {
        mostrarMensaje(err.message, "error");
    }
}

async function cargarUsuarios() {
    try {
        const res = await fetch(`${API}/usuarios`);
        if (!res.ok) throw new Error("No se pudieron cargar los veterinarios.");
        usuarios = await res.json();
        if (!usuarioSelect) return;

        usuarioSelect.innerHTML = `<option value="">Seleccionar veterinario</option>`;
        usuarios.forEach(u => {
            const nombre = `${u.nombre || ""} ${u.apellido || ""}`.trim() || u.correo || `Usuario #${u.id_usuario}`;
            usuarioSelect.insertAdjacentHTML(
                "beforeend",
                `<option value="${u.id_usuario}">${escapeHtml(nombre)}</option>`
            );
        });
    } catch (err) {
        mostrarMensaje(err.message, "error");
    }
}

function renderizarCalendario() {
    const contenedor = $("calendario-dias");
    const titulo = $("calendario-mes-titulo");
    if (!contenedor || !titulo) return;

    const fechaBase = new Date(anioCalendario, mesCalendario, 1);
    titulo.textContent = fechaBase.toLocaleDateString("es-CO", {
        month: "long",
        year: "numeric"
    }).replace(/^./, c => c.toUpperCase());

    const diasSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    contenedor.innerHTML = diasSemana.map(d => `<div class="cal-dia-enc">${d}</div>`).join("");

    const primerDia = (fechaBase.getDay() + 6) % 7;
    const totalDias = new Date(anioCalendario, mesCalendario + 1, 0).getDate();
    const hoyStr = hoy();
    const seleccionadaStr = fechaInput?.value || "";

    for (let i = 0; i < primerDia; i++) {
        contenedor.insertAdjacentHTML("beforeend", `<div></div>`);
    }

    for (let dia = 1; dia <= totalDias; dia++) {
        const fechaStr = `${anioCalendario}-${String(mesCalendario + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
        const esPasado = fechaStr < hoyStr;
        const esSel = fechaStr === seleccionadaStr ? "seleccionado" : "";

        contenedor.insertAdjacentHTML(
            "beforeend",
            `<button type="button" class="cal-dia ${esSel}" data-fecha="${fechaStr}" ${esPasado ? "disabled" : ""}>${dia}</button>`
        );
    }

    contenedor.querySelectorAll("button.cal-dia:not(:disabled)").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (fechaInput) fechaInput.value = btn.dataset.fecha;
            if (horaInput) horaInput.value = "";
            actualizarResumenFechaHora();
            renderizarCalendario();
            await consultarDisponibilidad();
        });
    });
}

function renderizarHorasDisponibles() {
    const panelTitulo = $("horas-dia-titulo");
    const gridHoras = $("lista-horas-disponibles");
    if (!panelTitulo || !gridHoras) return;

    const fechaSel = fechaInput?.value;
    if (!fechaSel) {
        panelTitulo.textContent = "Selecciona un día para ver horarios";
        gridHoras.innerHTML = "";
        return;
    }

    panelTitulo.textContent = `Horarios del ${fechaSel}`;
    gridHoras.innerHTML = "";

    HORARIOS_BASE.forEach(hora => {
        const ocupada = horasOcupadasActuales.includes(hora);
        const activa = horaInput?.value === hora && !ocupada ? "activa" : "";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = ocupada ? `${hora} (Ocupada)` : hora;
        btn.disabled = ocupada;
        btn.className = `hora-btn ${ocupada ? "hora-ocupada" : `hora-libre ${activa}`}`;

        if (!ocupada) {
            btn.addEventListener("click", () => {
                if (horaInput) horaInput.value = hora;
                actualizarResumenFechaHora();
                renderizarHorasDisponibles();
            });
        }

        gridHoras.appendChild(btn);
    });
}

async function consultarDisponibilidad() {
    const fecha = fechaInput?.value;
    const idUsuario = usuarioSelect?.value;

    if (!fecha) {
        horasOcupadasActuales = [];
        renderizarHorasDisponibles();
        return;
    }

    try {
        const params = new URLSearchParams({ fecha });
        if (idUsuario) params.set("id_usuario", idUsuario);

        const resp = await fetch(`${API}/citas/disponibilidad?${params.toString()}`);
        if (!resp.ok) return;

        const data = await resp.json();
        horasOcupadasActuales = Array.isArray(data.horasOcupadas) ? data.horasOcupadas : [];
        renderizarHorasDisponibles();
    } catch (err) {
        console.error("Error consultando disponibilidad:", err);
    }
}

async function abrirFormulario() {
    if (!formulario || !form) return;
    form.reset();
    if (idInput) idInput.value = "";
    if (estadoInput) estadoInput.value = "Programada";
    if (fechaInput) fechaInput.value = hoy();
    if (horaInput) horaInput.value = "";
    if (resultadoIdentificacion) resultadoIdentificacion.textContent = "";
    renderizarOpcionesMascotas(mascotas);

    const [y, m] = fechaInput.value.split("-").map(Number);
    anioCalendario = y;
    mesCalendario = m - 1;

    formulario.hidden = false;
    actualizarResumenFechaHora();
    renderizarCalendario();
    await consultarDisponibilidad();
}

function cerrarFormulario() {
    if (!formulario || !form) return;
    form.reset();
    if (idInput) idInput.value = "";
    formulario.hidden = true;
}

async function cargarCitas() {
    try {
        const respuesta = await fetch(`${API}/citas`);
        if (!respuesta.ok) throw new Error("No se pudieron cargar las citas desde el servidor.");

        citas = await respuesta.json();
        actualizarResumen(citas);
        aplicarFiltros();
    } catch (error) {
        citas = [];
        actualizarResumen([]);
        renderizarTabla([]);
        mostrarMensaje(error.message, "error");
    }
}

function actualizarResumen(lista) {
    if ($("total-citas")) $("total-citas").textContent = lista.length;
    if ($("citas-pendientes")) $("citas-pendientes").textContent = lista.filter(c => c.estado === "Programada").length;
    if ($("citas-atendidas")) $("citas-atendidas").textContent = lista.filter(c => c.estado === "Atendida").length;
    if ($("citas-canceladas")) $("citas-canceladas").textContent = lista.filter(c => c.estado === "Cancelada").length;
}

function aplicarFiltros() {
    const texto = (buscador?.value || "").trim().toLowerCase();
    const estadoSel = filtroEstado?.value || "";
    const fechaSel = filtroFecha?.value || "";

    const filtradas = citas.filter(cita => {
        const turno = (extraerTurnoDeObservaciones(cita.observaciones) || "").toLowerCase();
        const coincideTexto = !texto ||
            (cita.mascota || "").toLowerCase().includes(texto) ||
            (cita.veterinario || "").toLowerCase().includes(texto) ||
            (cita.motivo || "").toLowerCase().includes(texto) ||
            turno.includes(texto);

        const coincideEstado = !estadoSel || cita.estado === estadoSel;
        const coincideFecha = !fechaSel || cita.fecha === fechaSel;
        return coincideTexto && coincideEstado && coincideFecha;
    });

    if (resultadoFiltro) {
        resultadoFiltro.textContent = `Mostrando ${filtradas.length} de ${citas.length} registros.`;
    }
    renderizarTabla(filtradas);
}

function limpiarFiltros() {
    if (buscador) buscador.value = "";
    if (filtroEstado) filtroEstado.value = "";
    if (filtroFecha) filtroFecha.value = "";
    aplicarFiltros();
}

function renderizarTabla(lista) {
    if (!tabla) return;
    tabla.innerHTML = "";

    if (!lista || lista.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 18px;">
                    No hay citas registradas que coincidan con el filtro.
                </td>
            </tr>
        `;
        return;
    }

    lista.forEach(cita => {
        const estado = cita.estado || "Programada";
        const turnoAsignado = extraerTurnoDeObservaciones(cita.observaciones);

        const celdaTurno = turnoAsignado
            ? `<span class="turno-pill">${escapeHtml(turnoAsignado)}</span>`
            : `<span class="sin-turno">Al llegar</span>`;

        const btnDarTurno = (!turnoAsignado && estado === "Programada")
            ? `<button type="button" class="btn-accion btn-turno" data-accion="turno" data-id="${cita.id_cita}">Dar turno</button>`
            : "";

        tabla.insertAdjacentHTML(
            "beforeend",
            `
            <tr>
                <td>${celdaTurno}</td>
                <td>${escapeHtml(cita.mascota || `Mascota #${cita.id_mascota}`)}</td>
                <td>${escapeHtml(cita.veterinario || `Usuario #${cita.id_usuario}`)}</td>
                <td>${escapeHtml(cita.fecha || "")}</td>
                <td>${escapeHtml(cita.hora || "")}</td>
                <td>${escapeHtml(cita.motivo || "")}</td>
                <td>
                    <span class="estado-badge estado-${escapeHtml(estado.toLowerCase())}">${escapeHtml(estado)}</span>
                    <select class="select-estado-fila" data-id="${cita.id_cita}" title="Cambiar estado">
                        <option value="Programada" ${estado === "Programada" ? "selected" : ""}>Programada</option>
                        <option value="Atendida" ${estado === "Atendida" ? "selected" : ""}>Atendida</option>
                        <option value="Cancelada" ${estado === "Cancelada" ? "selected" : ""}>Cancelada</option>
                    </select>
                </td>
                <td>
                    <div class="acciones">
                        ${btnDarTurno}
                        <button type="button" class="btn-accion btn-ver" data-accion="ver" data-id="${cita.id_cita}">Ver</button>
                    </div>
                </td>
            </tr>
            `
        );
    });
}

async function guardarCita(evento) {
    evento.preventDefault();

    const payload = {
        id_mascota: Number(mascotaSelect?.value),
        id_usuario: Number(usuarioSelect?.value),
        fecha: fechaInput?.value,
        hora: horaInput?.value,
        motivo: motivoInput?.value.trim(),
        observaciones: observacionesInput?.value.trim() || null,
        estado: estadoInput?.value || "Programada"
    };

    if (!payload.id_mascota || !payload.id_usuario || !payload.fecha || !payload.hora || !payload.motivo) {
        mostrarMensaje("Selecciona mascota, veterinario, un día y una hora en el calendario, y el motivo.", "error");
        return;
    }

    if (horasOcupadasActuales.includes(payload.hora)) {
        mostrarMensaje(`La hora ${payload.hora} ya está ocupada.`, "error");
        return;
    }

    try {
        const respuesta = await fetch(`${API}/citas`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await respuesta.json();
        if (!respuesta.ok) throw new Error(data.mensaje || "No se pudo guardar la cita.");

        alert("Cita agendada correctamente. El turno se entregará cuando el cliente llegue a su cita.");
        cerrarFormulario();
        await cargarCitas();
    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}

async function manejarAccionesTabla(evento) {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;

    const accion = boton.dataset.accion;
    const idCita = Number(boton.dataset.id);
    const cita = citas.find(item => Number(item.id_cita) === idCita);
    if (!cita) return;

    if (accion === "ver") {
        abrirModalDetalle(cita);
        return;
    }

    if (accion === "turno") {
        const ahora = new Date();
        const horaActual = ahora.toTimeString().slice(0, 5);
        const fechaHoy = hoy();
        let avisoPuntualidad = "";

        if (cita.fecha && cita.hora) {
            if (cita.fecha > fechaHoy) {
                avisoPuntualidad = `\nAviso: esta cita está agendada para el ${cita.fecha} a las ${cita.hora}.`;
            } else if (cita.fecha === fechaHoy && horaActual > cita.hora) {
                avisoPuntualidad = `\nAviso: la hora agendada era ${cita.hora} y son las ${horaActual} (llegada tarde).`;
            } else if (cita.fecha === fechaHoy) {
                avisoPuntualidad = `\nCliente dentro del tiempo de su cita (${cita.hora}).`;
            }
        }

        if (!confirm(`¿Registrar llegada de ${cita.mascota} y asignar turno?${avisoPuntualidad}`)) return;

        try {
            const resp = await fetch(`${API}/citas/${idCita}/turno`, { method: "PATCH" });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.mensaje || "No se pudo asignar el turno.");

            alert(`Turno asignado: ${data.turno} (Hora de llegada: ${data.hora_llegada})`);
            await cargarCitas();
        } catch (err) {
            mostrarMensaje(err.message, "error");
        }
    }
}

async function manejarCambioEstadoSelect(evento) {
    const select = evento.target.closest("select.select-estado-fila");
    if (!select) return;

    const idCita = Number(select.dataset.id);
    const nuevoEstado = select.value;

    try {
        const resp = await fetch(`${API}/citas/${idCita}/estado`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: nuevoEstado })
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.mensaje || "No se pudo cambiar el estado.");

        await cargarCitas();
    } catch (err) {
        mostrarMensaje(err.message, "error");
        await cargarCitas();
    }
}

function abrirModalDetalle(cita) {
    if (!modal) return;
    if ($("detalle-estado")) $("detalle-estado").textContent = cita.estado || "-";
    if ($("detalle-mascota")) $("detalle-mascota").textContent = cita.mascota || "-";
    if ($("detalle-veterinario")) $("detalle-veterinario").textContent = cita.veterinario || "-";
    if ($("detalle-fecha")) $("detalle-fecha").textContent = cita.fecha || "-";
    if ($("detalle-hora")) $("detalle-hora").textContent = cita.hora || "-";
    if ($("detalle-motivo")) $("detalle-motivo").textContent = cita.motivo || "-";
    if ($("detalle-observaciones")) $("detalle-observaciones").textContent = cita.observaciones || "Sin observaciones";
    modal.hidden = false;
}

function cerrarModal() {
    if (!modal) return;
    modal.hidden = true;
}

async function guardarCita(evento) {
    evento.preventDefault();

    if (!mascotaSelect?.value) {
        if ((buscarIdentificacionInput?.value || "").trim()) {
            buscarMascotaPorIdentificacion();
        }
        if (!mascotaSelect?.value) {
            mostrarMensaje("Primero busca al cliente/paciente por identificación y selecciona la mascota.", "error");
            buscarIdentificacionInput?.focus();
            return;
        }
    }

    const payload = {
        id_mascota: Number(mascotaSelect.value),
        id_usuario: Number(usuarioSelect?.value),
        fecha: fechaInput?.value,
        hora: horaInput?.value,
        motivo: motivoInput?.value.trim(),
        observaciones: observacionesInput?.value.trim() || null,
        estado: estadoInput?.value || "Programada"
    };

    if (!payload.id_usuario || !payload.motivo) {
        mostrarMensaje("Completa el veterinario y el motivo de la consulta.", "error");
        return;
    }

    if (!payload.fecha || !payload.hora) {
        mostrarMensaje("Selecciona un día y una hora disponible en el calendario de abajo.", "error");
        return;
    }

    if (horasOcupadasActuales.includes(payload.hora)) {
        mostrarMensaje(`La hora ${payload.hora} ya está ocupada.`, "error");
        return;
    }

    try {
        const respuesta = await fetch(`${API}/citas`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await respuesta.json();
        if (!respuesta.ok) throw new Error(data.mensaje || "No se pudo guardar la cita.");

        alert("Cita agendada correctamente. El turno se entregará cuando el cliente llegue a su cita.");
        cerrarFormulario();
        await cargarCitas();
    } catch (error) {
        mostrarMensaje(error.message, "error");
    }
}