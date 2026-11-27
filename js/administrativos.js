document.addEventListener('DOMContentLoaded', () => {
    const formulario = document.getElementById('formularioAdministrativos');
    const tablaCuerpo = document.querySelector('#tablaAdministrativos tbody');

    const API_URL = 'http://localhost:3001/api/usuarios/registro';

    // Ajusta las claves según los 'value' de tu <select id="cargo">
    // Roles del sistema: 1 = Admin, 2 = Vet, 3 = Recepcionista, 6 = Admin Principal
    const mapaCargos = {
        '1': 1,
        '2': 2,
        '3': 3,
        '6': 6,
        'Administrador': 1,
        'Veterinario': 2,
        'Recepcionista': 3,
        'Admin Principal': 6
    };

    // Arreglo temporal para mostrar registros en la tabla
    let listaAdministrativos = [];

    formulario.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nombre = document.getElementById('nombre').value.trim();
        const apellido = document.getElementById('apellido').value.trim();
        const tipoDocumento = document.getElementById('tipoDocumento').value;
        const documento = document.getElementById('documento').value.trim();
        const telefono = document.getElementById('telefono').value.trim();
        const correo = document.getElementById('correo').value.trim();
        const cargo = document.getElementById('cargo').value;
        const estado = document.getElementById('estado').value;

        const idRol = mapaCargos[cargo];

        if (!idRol) {
            alert('Selecciona un cargo/rol válido antes de guardar.');
            return;
        }

        try {
            const respuesta = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    nombre,
                    apellido,
                    documento,
                    correo,
                    id_rol: idRol
                    // No enviamos 'contrasena': el backend toma la cédula (documento)
                })
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                alert(datos.mensaje || 'No se pudo registrar el usuario administrativo.');
                return;
            }

            const nuevoAdministrativo = {
                id_usuario: datos.id_usuario,
                nombre,
                apellido,
                tipoDocumento,
                documento,
                telefono,
                correo,
                cargo,
                estado
            };

            listaAdministrativos.push(nuevoAdministrativo);
            actualizarTabla();
            formulario.reset();

            alert(`Registrado correctamente. Contraseña inicial (cédula): ${documento}`);
        } catch (error) {
            console.error('Error al registrar administrativo:', error);
            alert('No fue posible conectar con el servidor.');
        }
    });

    function actualizarTabla() {
        tablaCuerpo.innerHTML = '';

        if (listaAdministrativos.length === 0) {
            tablaCuerpo.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; color: #7f8c8d;">
                        No hay personal administrativo registrado.
                    </td>
                </tr>
            `;
            return;
        }

        listaAdministrativos.forEach((persona) => {
            const fila = document.createElement('tr');

            fila.innerHTML = `
                <td>${persona.tipoDocumento} - ${persona.documento}</td>
                <td>${persona.nombre} ${persona.apellido}</td>
                <td>${persona.telefono}</td>
                <td>${persona.correo}</td>
                <td>${persona.cargo}</td>
                <td><strong>${persona.estado}</strong></td>
            `;

            tablaCuerpo.appendChild(fila);
        });
    }

    actualizarTabla();
});