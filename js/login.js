async function ingresar() {
    const correo = document.getElementById("correo").value.trim();
    const contrasena = document.getElementById("contrasena").value.trim();

    if (correo === "" || contrasena === "") {
        alert("Debe ingresar correo y contraseña");
        return;
    }

    const datos = {
        correo: correo,
        contrasena: contrasena
    };

    try {
        const respuesta = await fetch("http://localhost:3001/api/usuarios/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {
            const sesionUsuario = {
                id_usuario: resultado.id_usuario,
                nombre: resultado.nombre,
                apellido: resultado.apellido,
                correo: resultado.correo,
                id_rol: Number(resultado.id_rol),
                rol: resultado.rol
            };

            localStorage.setItem(
                "usuarioDoctorWilson",
                JSON.stringify(sesionUsuario)
            );

            alert(resultado.mensaje);

            switch (sesionUsuario.id_rol) {
                case 4:
                    window.location.href = "principal-cliente.html";
                    break;
                case 1:
                case 6:
                case 2:
                case 3:
                    window.location.href = "principal.html";
                    break;
                default:
                    window.location.href = "principal.html";
                    break;
            }
        } else {
            alert(resultado.mensaje);
        }
    } catch (error) {
        console.error(error);
        alert("No fue posible conectar con el servidor");
    }
}