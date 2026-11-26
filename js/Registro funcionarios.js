const sesionRaw = localStorage.getItem("usuarioDoctorWilson");
const sesionActual = sesionRaw ? JSON.parse(sesionRaw) : null;

if (!sesionActual) {
    alert("Debes iniciar sesión primero");
    window.location.href = "login.html";
} else if (![1, 6].includes(Number(sesionActual.id_rol))) {
    alert("No tienes permisos para registrar funcionarios");
    window.location.href = "principal.html";
}

const formulario = document.getElementById("formularioRegistro");

formulario.addEventListener("submit", async function(event) {

    event.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const apellido = document.getElementById("apellido").value.trim();
    const documento = document.getElementById("documento").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value.trim();
    const confirmarContrasena = document.getElementById("confirmarContrasena").value.trim();
    const idRol = document.getElementById("id_rol").value.trim()

    if(
        nombre === "" ||
        apellido === "" ||
        documento === "" ||
        correo === "" ||
        contrasena === "" ||
        confirmarContrasena === ""
    ) {
        alert("Todos los campos son obligatorios");
        return;
    }

    if(contrasena !== confirmarContrasena) {
        alert("Las contraseñas no coinciden");
        return;
    }

    if(!correo.includes("@")) {
        alert("Ingrese un correo válido");
        return;
    }

    const rolesPermitidos = ["1", "2", "3", "6"];

if (!rolesPermitidos.includes(idRol)) {
    alert("Seleccione un rol de funcionario válido");
    return;
}

    const datos = {
        nombre: nombre,
        apellido: apellido,
        documento: documento,
        correo: correo,
        contrasena: contrasena,
        id_rol: Number(idRol)

    };

    try {

        const respuesta = await fetch(
            "http://localhost:3001/api/usuarios/registro",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if(respuesta.ok) {

            alert(resultado.mensaje);

            formulario.reset();

            window.location.href = "inicio.html";

        } else {

            alert(resultado.mensaje);

        }

    } catch(error) {

        console.error(error);

        alert("No fue posible conectar con el servidor");

    }

});