const API_VACUNAS = "http://localhost:3001/api/vacunas";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("form");
    const btnLimpiar = document.querySelector("button[type='reset'], .btn-limpiar, #btnLimpiar");
    const btnActualizar = document.querySelector("#btnActualizar, .btn-actualizar");
    const inputBuscar = document.querySelector("input[type='search'], input[placeholder*='Buscar'], #buscarVacuna");
    const btnLimpiarFiltro = document.querySelector("#btnLimpiarFiltro, .btn-limpiar-filtro");
    const tbody = document.querySelector("table tbody");

    let vacunasCache = [];
    let idEditando = null;

    // Obtener campos del formulario de forma flexible
    function obtenerCamposFormulario() {
        const inputs = Array.from(document.querySelectorAll("form input, form textarea, form select"));

        const porNombreOId = (claves) => inputs.find((el) => {
            const ident = `${el.id || ""} ${el.name || ""} ${el.placeholder || ""}`.toLowerCase();
            return claves.some((c) => ident.includes(c));
        });

        const nombreEl = document.querySelector("#nombre, [name='nombre']") || porNombreOId(["nombre"]);
        const dosisEl = document.querySelector("#dosis, [name='dosis']") || porNombreOId(["dosis", "ml"]);
        const fabricanteEl = document.querySelector("#fabricante, [name='fabricante']") || porNombreOId(["fabricante", "laboratorio"]);
        const descripcionEl = document.querySelector("#descripcion, [name='descripcion']") || porNombreOId(["descripción", "descripcion"]);

        return { nombreEl, dosisEl, fabricanteEl, descripcionEl };
    }

    function limpiarFormulario() {
        const { nombreEl, dosisEl, fabricanteEl, descripcionEl } = obtenerCamposFormulario();
        if (nombreEl) nombreEl.value = "";
        if (dosisEl) dosisEl.value = "";
        if (fabricanteEl) fabricanteEl.value = "";
        if (descripcionEl) descripcionEl.value = "";
        idEditando = null;

        const btnSubmit = form?.querySelector("button[type='submit']");
        if (btnSubmit) btnSubmit.textContent = "💾 Guardar vacuna";
    }

    function escaparHTML(texto) {
        return String(texto ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function renderizarTabla(lista) {
        if (!tbody) return;

        if (!Array.isArray(lista) || lista.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;">No hay vacunas registradas.</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = lista.map((v, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td>${escaparHTML(v.nombre)}</td>
                <td>${escaparHTML(v.dosis || "-")}</td>
                <td>${escaparHTML(v.fabricante || "-")}</td>
                <td>${escaparHTML(v.descripcion || "-")}</td>
                <td>
                    <button type="button" onclick="prepararEdicion(${v.id_vacuna})">Editar</button>
                    <button type="button" onclick="eliminarVacuna(${v.id_vacuna})">Eliminar</button>
                </td>
            </tr>
        `).join("");
    }

    async function cargarVacunas() {
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;">Cargando...</td>
                </tr>
            `;
        }

        try {
            const resp = await fetch(API_VACUNAS);
            if (!resp.ok) throw new Error("Error al consultar vacunas");
            vacunasCache = await resp.json();
            aplicarFiltro();
        } catch (err) {
            console.error(err);
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align:center;">Error al cargar vacunas. Verifica que el servidor esté activo.</td>
                    </tr>
                `;
            }
        }
    }

    function aplicarFiltro() {
        const termino = (inputBuscar?.value || "").trim().toLowerCase();
        if (!termino) {
            renderizarTabla(vacunasCache);
            return;
        }

        const filtradas = vacunasCache.filter((v) =>
            String(v.nombre || "").toLowerCase().includes(termino) ||
            String(v.fabricante || "").toLowerCase().includes(termino) ||
            String(v.descripcion || "").toLowerCase().includes(termino)
        );
        renderizarTabla(filtradas);
    }

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            const { nombreEl, dosisEl, fabricanteEl, descripcionEl } = obtenerCamposFormulario();
            const nombre = (nombreEl?.value || "").trim();
            const dosis = (dosisEl?.value || "").trim();
            const fabricante = (fabricanteEl?.value || "").trim();
            const descripcion = (descripcionEl?.value || "").trim();

            if (!nombre) {
                alert("El nombre de la vacuna es obligatorio.");
                nombreEl?.focus();
                return;
            }

            const payload = {
                nombre,
                dosis: dosis || null,
                fabricante: fabricante || null,
                descripcion: descripcion || null
            };

            const url = idEditando ? `${API_VACUNAS}/${idEditando}` : API_VACUNAS;
            const metodo = idEditando ? "PUT" : "POST";

            try {
                const resp = await fetch(url, {
                    method: metodo,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const data = await resp.json();

                if (!resp.ok) {
                    alert(data.mensaje || "No fue posible guardar la vacuna.");
                    return;
                }

                alert(data.mensaje || (idEditando ? "Vacuna actualizada correctamente" : "Vacuna registrada correctamente"));
                limpiarFormulario();
                await cargarVacunas();
            } catch (err) {
                console.error(err);
                alert("Error de conexión con el servidor.");
            }
        });
    }

    window.prepararEdicion = function (id) {
        const vacuna = vacunasCache.find((v) => Number(v.id_vacuna) === Number(id));
        if (!vacuna) return;

        const { nombreEl, dosisEl, fabricanteEl, descripcionEl } = obtenerCamposFormulario();
        if (nombreEl) nombreEl.value = vacuna.nombre || "";
        if (dosisEl) dosisEl.value = vacuna.dosis || "";
        if (fabricanteEl) fabricanteEl.value = vacuna.fabricante || "";
        if (descripcionEl) descripcionEl.value = vacuna.descripcion || "";

        idEditando = vacuna.id_vacuna;
        const btnSubmit = form?.querySelector("button[type='submit']");
        if (btnSubmit) btnSubmit.textContent = "💾 Actualizar vacuna";
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.eliminarVacuna = async function (id) {
        if (!confirm("¿Deseas eliminar esta vacuna?")) return;

        try {
            const resp = await fetch(`${API_VACUNAS}/${id}`, { method: "DELETE" });
            const data = await resp.json();

            if (!resp.ok) {
                alert(data.mensaje || "No se pudo eliminar la vacuna.");
                return;
            }

            alert(data.mensaje || "Vacuna eliminada correctamente");
            await cargarVacunas();
        } catch (err) {
            console.error(err);
            alert("Error de conexión al eliminar la vacuna.");
        }
    };

    btnLimpiar?.addEventListener("click", (e) => {
        e.preventDefault();
        limpiarFormulario();
    });

    btnActualizar?.addEventListener("click", cargarVacunas);
    inputBuscar?.addEventListener("input", aplicarFiltro);
    btnLimpiarFiltro?.addEventListener("click", () => {
        if (inputBuscar) inputBuscar.value = "";
        aplicarFiltro();
    });

    cargarVacunas();
});