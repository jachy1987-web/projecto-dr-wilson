// 1. Constantes de configuración y referencias al DOM
const API_URL = "http://localhost:3001/api/facturas";

const formFiltros = document.getElementById("formFiltrosRporte");
const inputFechaInicio = document.getElementById("fechaInicio");
const inputFechaFin = document.getElementById("fechaFin");
const btnLimpiar = document.getElementById("btnLimpiarFiltros");

const totalFacturado = document.getElementById("totalFacturado");
const cantidadFacturasEl = document.getElementById("cantidadFacturas");
const estadoReporteEl = document.getElementById("cuerpoTablaReporte");

let todasLasFacturas = [];

// 2. Funciones auxiliares (lógica reutilizable)
function formatearMoneda(valor) {
    const numero = Number(valor) || 0;
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(numero);
}

function normaLizarFecha(fechaRaw) {
    if (!fechaRaw) return "";
    return String(fechaRaw).slice(0, 10);
}

// 3. Renderizar KPIs y tabla a partir de una lista de facturas
function renderizarReporte(listaFacturas) {
    let sumaTotal = 0;

    listaFacturas.forEach((factura) => {
        const monto = Number(factura.total ?? factura.total_factura ?? factura.monto ?? 0) || 0;
        sumaTotal += monto;
    });

    totalFacturadoEl.textContent = formatearMoneda(sumaTotal);
    cantidadFacturasEl.textContent = listaFacturas.length;
    estadoReporteEl.textContent = `Mostrando ${listaFacturas.length} factura(s)`;

    if (listaFacturas.length === 0) {
        cuerpoTablaEl.innerHTML = `
            <tr>
                <td colspan="5" class="texto-centrado">No se encontraron facturas en el rango seleccionado.</td>
            </tr>
        `;
        return;
    }

    cuerpoTablaEl.innerHTML = listaFacturas
        .map((factura, indice) => {
            const idFactura = factura.id ?? factura.id_factura ?? factura.numero ?? "-";
            const fecha = normalizarFecha(factura.fecha ?? factura.fecha_emision ?? factura.created_at) || "-";
            const cliente = factura.cliente ?? factura.nombre_cliente ?? factura.id_cliente ?? "Cliente general";
            const monto = Number(factura.total ?? factura.total_factura ?? factura.monto ?? 0) || 0;

            return `
                <tr>
                    <td>${indice + 1}</td>
                    <td>${idFactura}</td>
                    <td>${fecha}</td>
                    <td>${cliente}</td>
                    <td>${formatearMoneda(monto)}</td>
                </tr>
            `;
        })
        .join("");
}

// 4. Obtener facturas desde el backend y filtrar por fechas
async function cargarFacturas() {
    estadoReporteEl.textContent = "Cargando facturas...";

    try {
        const respuesta = await fetch(API_URL);

        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }

        const data = await respuesta.json();
        todasLasFacturas = Array.isArray(data) ? data : (data.facturas ?? data.data ?? []);
        aplicarFiltros();
    } catch (error) {
        console.error("Error al cargar facturas:", error);
        estadoReporteEl.textContent = "Error al conectar con el servidor";
        totalFacturadoEl.textContent = formatearMoneda(0);
        cantidadFacturasEl.textContent = 0;
        cuerpoTablaEl.innerHTML = `
            <tr>
                <td colspan="5" class="texto-centrado">No se pudieron cargar las facturas. Verifica que el backend esté activo.</td>
            </tr>
        `;
    }
}

function aplicarFiltros() {
    const inicio = inputFechaInicio.value;
    const fin = inputFechaFin.value;

    if (inicio && fin && inicio > fin) {
        estadoReporteEl.textContent = "La fecha inicial no puede ser mayor que la final";
        cuerpoTablaEl.innerHTML = `
            <tr>
                <td colspan="5" class="texto-centrado">Corrige el rango de fechas para generar el reporte.</td>
            </tr>
        `;
        return;
    }

    const filtradas = todasLasFacturas.filter((factura) => {
        const fechaFactura = normalizarFecha(factura.fecha ?? factura.fecha_emision ?? factura.created_at);

        if (!fechaFactura && (inicio || fin)) {
            return false;
        }

        if (inicio && fechaFactura < inicio) {
            return false;
        }

        if (fin && fechaFactura > fin) {
            return false;
        }

        return true;
    });

    renderizarReporte(filtradas);
}

// 5. Eventos de la interfaz y carga inicial
formFiltros.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aplicarFiltros();
});

btnLimpiar.addEventListener("click", () => {
    inputFechaInicio.value = "";
    inputFechaFin.value = "";
    aplicarFiltros();
});

document.addEventListener("DOMContentLoaded", () => {
    cargarFacturas();
});

