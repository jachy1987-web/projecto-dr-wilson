const express = require("express");
const conexion = require("./backend/db");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ======================================================
// FUNCIONES AUXILIARES
// ======================================================

function esIdValido(id) {
    return Number.isInteger(Number(id)) && Number(id) > 0;
}

function esObligatorio(valor) {
    return valor !== undefined &&
           valor !== null &&
           String(valor).trim() !== "";
}

function responderError(res, error, mensaje) {
    console.error(mensaje, error);

    return res.status(500).json({
        mensaje: mensaje
    });
}

// ======================================================
// INICIO
// ======================================================

app.get("/", function (req, res) {
    res.json({
        mensaje: "Servidor de Doctor Wilson funcionando correctamente",
        puerto: PORT,
        estado: "activo"
    });
});

// ======================================================
// PROPIETARIOS
// ======================================================

// CREAR
app.post("/api/propietarios", function (req, res) {

    const {
        tipo_documento,
        nombre,
        apellido,
        documento,
        telefono,
        correo,
        direccion
    } = req.body;

    if (
        !esObligatorio(nombre) ||
        !esObligatorio(apellido) ||
        !esObligatorio(documento) ||
        !esObligatorio(telefono)
    ) {
        return res.status(400).json({
            mensaje: "Nombre, apellido, documento y teléfono son obligatorios"
        });
    }

    const tipoDocumento = (req.body.tipo_documento || "CC").trim();

    const sql = `
        INSERT INTO propietarios
        (
           tipo_documento,
        nombre,
            apellido,
            documento,
            telefono,
            correo,
            direccion
            
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            (tipo_documento || "CC").trim(),
            nombre.trim(),
            apellido.trim(),
            documento.trim(),
            telefono.trim(),
            correo || null,
            direccion || null
        ],
        function (error, resultado) {

            if (error) {

                if (error.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        mensaje: "El documento o correo ya está registrado"
                    });
                }

                return responderError(
                    res,
                    error,
                    "Error al registrar el propietario"
                );
            }

            res.status(201).json({
                mensaje: "Propietario registrado correctamente",
                id_propietario: resultado.insertId
            });
        }
    );
});

// CONSULTAR
app.get("/api/propietarios", function (req, res) {

    const limite = Number(req.query.limite) || 50;

    const sql = `
        SELECT
            id_propietario,
            nombre,
            apellido,
            documento,
            telefono,
            correo,
            direccion
        FROM propietarios
        ORDER BY nombre ASC, apellido ASC
        LIMIT ?
    `;

    conexion.query(sql, [limite], function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar los propietarios"
            );
        }

        res.json(resultado);
    });
});

// CONSULTAR UNO
app.get("/api/propietarios/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de propietario no válido"
        });
    }

    const sql = `
        SELECT
            id_propietario,
            nombre,
            apellido,
            documento,
            telefono,
            correo,
            direccion
        FROM propietarios
        WHERE id_propietario = ?
    `;

    conexion.query(sql, [id], function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar el propietario"
            );
        }

        if (resultado.length === 0) {
            return res.status(404).json({
                mensaje: "Propietario no encontrado"
            });
        }

        res.json(resultado[0]);
    });
});

// ACTUALIZAR
app.put("/api/propietarios/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de propietario no válido"
        });
    }

    const {
        nombre,
        apellido,
        documento,
        telefono,
        correo,
        direccion
    } = req.body;

    if (
        !esObligatorio(nombre) ||
        !esObligatorio(apellido) ||
        !esObligatorio(documento) ||
        !esObligatorio(telefono)
    ) {
        return res.status(400).json({
            mensaje: "Nombre, apellido, documento y teléfono son obligatorios"
        });
    }

    const sql = `
        UPDATE propietarios
        SET
            nombre = ?,
            apellido = ?,
            documento = ?,
            telefono = ?,
            correo = ?,
            direccion = ?
        WHERE id_propietario = ?
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            apellido.trim(),
            documento.trim(),
            telefono.trim(),
            correo || null,
            direccion || null,
            id
        ],
        function (error, resultado) {

            if (error) {

                if (error.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        mensaje: "El documento o correo ya está registrado"
                    });
                }

                return responderError(
                    res,
                    error,
                    "Error al actualizar el propietario"
                );
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: "Propietario no encontrado"
                });
            }

            res.json({
                mensaje: "Propietario actualizado correctamente"
            });
        }
    );
});

// ELIMINAR
app.delete("/api/propietarios/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de propietario no válido"
        });
    }

    const sql = `
        DELETE FROM propietarios
        WHERE id_propietario = ?
    `;

    conexion.query(sql, [id], function (error, resultado) {

        if (error) {

            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    mensaje: "No se puede eliminar el propietario porque tiene mascotas o facturas asociadas"
                });
            }

            return responderError(
                res,
                error,
                "Error al eliminar el propietario"
            );
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: "Propietario no encontrado"
            });
        }

        res.json({
            mensaje: "Propietario eliminado correctamente"
        });
    });
});

// ======================================================
// USUARIOS
// ======================================================


// REGISTRO
app.post("/api/usuarios/registro", async function (req, res) {
    const {
        nombre,
        apellido,
        documento,
        correo,
        contrasena,
        id_rol
    } = req.body;

    const rolesValidos = [1, 2, 3, 4, 6];
    const rolFinal = id_rol === undefined || id_rol === null || id_rol === ""
        ? 4
        : Number(id_rol);

    if (!rolesValidos.includes(rolFinal)) {
        return res.status(400).json({
            mensaje: "El rol seleccionado no es válido"
        });
    }

    if (
        !esObligatorio(nombre) ||
        !esObligatorio(apellido) ||
        !esObligatorio(documento) ||
        !esObligatorio(correo)
    ) {
        return res.status(400).json({
            mensaje: "Nombre, apellido, documento y correo son obligatorios"
        });
    }

    // Si no llega contraseña, asigna el número de cédula (documento)
    const claveBase = esObligatorio(contrasena)
        ? String(contrasena).trim()
        : String(documento).trim();

    try {
        const contrasenaHash = await bcrypt.hash(claveBase, 10);

        const sql = `
            INSERT INTO usuarios
            (
                nombre,
                apellido,
                documento,
                correo,
                contrasena,
                id_rol
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        conexion.query(
            sql,
            [
                nombre.trim(),
                apellido.trim(),
                documento.trim(),
                correo.trim(),
                contrasenaHash,
                rolFinal
            ],
            function (error, resultado) {
                if (error) {
                    if (error.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            mensaje: "El documento o correo ya está registrado"
                        });
                    }

                    return responderError(
                        res,
                        error,
                        "Error al registrar el usuario"
                    );
                }

                res.status(201).json({
                    mensaje: "Usuario registrado correctamente",
                    id_usuario: resultado.insertId
                });
            }
        );
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensaje: "Error al procesar la contraseña"
        });
    }
});

// LOGIN
app.post("/api/usuarios/login", function (req, res) {

    const {
        correo,
        contrasena
    } = req.body;

    if (
        !esObligatorio(correo) ||
        !esObligatorio(contrasena)
    ) {
        return res.status(400).json({
            mensaje: "Correo y contraseña son obligatorios"
        });
    }

    const sql = `
    SELECT
        u.id_usuario,
        u.nombre,
        u.apellido,
        u.documento,
        u.correo,
        u.contrasena,
        u.id_rol,
        r.nombre AS rol
    FROM usuarios u
    INNER JOIN roles r ON u.id_rol = r.id_rol
    WHERE u.correo = ?
`;

    conexion.query(
        sql,
        [correo.trim()],
        async function (error, resultados) {

            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al iniciar sesión"
                );
            }

            if (resultados.length === 0) {
                return res.status(401).json({
                    mensaje: "Correo o contraseña incorrectos"
                });
            }

            const usuario = resultados[0];

            try {
                const correcta = await bcrypt.compare(
                    contrasena,
                    usuario.contrasena
                );

                if (!correcta) {
                    return res.status(401).json({
                        mensaje: "Correo o contraseña incorrectos"
                    });
                }

                res.json({
                    mensaje: "Inicio de sesión exitoso",
                    id_usuario: usuario.id_usuario,
                    nombre: usuario.nombre,
                    apellido: usuario.apellido,
                    correo: usuario.correo,
                    id_rol: usuario.id_rol,
                    rol: usuario.rol
                });

            } catch (error) {
                console.error(error);
                res.status(500).json({
                    mensaje: "Error al validar la contraseña"
                });
            }
        }
    );
});

// CONSULTAR USUARIOS
app.get("/api/usuarios", function (req, res) {

    const sql = `
        SELECT
            id_usuario,
            nombre,
            apellido,
            documento,
            correo,
            id_rol
        FROM usuarios
        ORDER BY nombre ASC, apellido ASC
    `;

    conexion.query(sql, function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar los usuarios"
            );
        }

        res.json(resultado);
    });
});

// ======================================================
// ESPECIES
// ======================================================

app.get("/api/especies", function (req, res) {

    const sql = `
        SELECT
            id_especie,
            nombre,
            descripcion
        FROM especies
        ORDER BY nombre ASC
    `;

    conexion.query(sql, function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las especies"
            );
        }

        res.json(resultado);
    });
});

// ======================================================
// RAZAS
// ======================================================

app.get("/api/razas", function (req, res) {

    const sql = `
        SELECT
            r.id_raza,
            r.nombre,
            r.descripcion,
            r.id_especie,
            e.nombre AS especie
        FROM razas r
        INNER JOIN especies e
            ON r.id_especie = e.id_especie
        ORDER BY r.nombre ASC
    `;

    conexion.query(sql, function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las razas"
            );
        }

        res.json(resultado);
    });
});

// ======================================================
// MASCOTAS
// ======================================================

// CREAR MASCOTA
app.post("/api/mascotas", function (req, res) {

    const {
        nombre,
        sexo,
        fecha_nacimiento,
        color,
        id_especie,
        id_raza,
        id_propietario
    } = req.body;

    if (
        !esObligatorio(nombre) ||
        !esObligatorio(sexo) ||
        !esObligatorio(id_especie) ||
        !esObligatorio(id_propietario)
    ) {
        return res.status(400).json({
            mensaje: "Nombre, sexo, especie y propietario son obligatorios"
        });
    }

    if (sexo !== "Macho" && sexo !== "Hembra") {
        return res.status(400).json({
            mensaje: "El sexo debe ser Macho o Hembra"
        });
    }

    const sql = `
        INSERT INTO mascotas
        (
            nombre,
            sexo,
            fecha_nacimiento,
            color,
            id_especie,
            id_raza,
            id_propietario
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            sexo,
            fecha_nacimiento || null,
            color || null,
            id_especie,
            id_raza || null,
            id_propietario
        ],
        function (error, resultado) {

            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al registrar la mascota"
                );
            }

            res.status(201).json({
                mensaje: "Mascota registrada correctamente",
                id_mascota: resultado.insertId
            });
        }
    );
})

// BUSCAR MASCOTAS POR NOMBRE (Debe ir antes de la ruta general)
app.get("/api/mascotas/buscar", function (req, res) {

    const termino = (req.query.termino || "").trim();
    const patron = `%${termino}%`;

    const sql = `
        SELECT
            m.id_mascota,
            m.nombre,
            m.sexo,
            m.fecha_nacimiento,
            m.color,
            e.nombre AS especie,
            r.nombre AS raza,
            CONCAT(p.nombre, ' ', p.apellido) AS propietario,
            p.documento AS documento_propietario
        FROM mascotas m
        INNER JOIN especies e ON m.id_especie = e.id_especie
        LEFT JOIN razas r ON m.id_raza = r.id_raza
        INNER JOIN propietarios p ON m.id_propietario = p.id_propietario
        WHERE m.nombre LIKE ?
           OR CONCAT(p.nombre, ' ', p.apellido) LIKE ?
           OR e.nombre LIKE ?
        ORDER BY m.nombre ASC
        LIMIT 50
    `;

    conexion.query(sql, [patron, patron, patron], function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al buscar las mascotas"
            );
        }

        res.json(resultado);
    });
});

// CONSULTAR MASCOTAS (con paginación y filtro por propietario)
app.get("/api/mascotas", function (req, res) {

    const limite = Number(req.query.limite) || 50;
    const id_propietario = req.query.id_propietario;

    let sql = `
        SELECT
            m.id_mascota,
            m.nombre,
            m.sexo,
            m.fecha_nacimiento,
            m.color,
            e.nombre AS especie,
            r.nombre AS raza,
            CONCAT(p.nombre, ' ', p.apellido) AS propietario,
            p.documento AS documento_propietario
        FROM mascotas m
        INNER JOIN especies e ON m.id_especie = e.id_especie
        LEFT JOIN razas r ON m.id_raza = r.id_raza
        INNER JOIN propietarios p ON m.id_propietario = p.id_propietario
    `;

    const parametros = [];

    if (id_propietario) {
        sql += ` WHERE m.id_propietario = ?`;
        parametros.push(id_propietario);
    }

    sql += ` ORDER BY m.nombre ASC LIMIT ?`;
    parametros.push(limite);

    conexion.query(sql, parametros, function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las mascotas"
            );
        }

        res.json(resultado);
    });
});

// ELIMINAR MASCOTA
app.delete("/api/mascotas/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de mascota no válido"
        });
    }

    const sql = `
        DELETE FROM mascotas
        WHERE id_mascota = ?
    `;

    conexion.query(sql, [id], function (error, resultado) {

        if (error) {

            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    mensaje: "No se puede eliminar la mascota porque tiene citas, vacunas o registros asociados"
                });
            }

            return responderError(
                res,
                error,
                "Error al eliminar la mascota"
            );
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: "Mascota no encontrada"
            });
        }

        res.json({
            mensaje: "Mascota eliminada correctamente"
        });
    });
});
//=======================================================
// VACUNAS
//=======================================================

// CONSULTAR
// ======================================================
// VACUNAS  (Johnny)
// ======================================================

// CONSULTAR
app.get("/api/vacunas", function (req, res) {

    const sql = `
        SELECT
            id_vacuna,
            nombre,
            descripcion,
            dosis,
            fabricante
        FROM vacunas
        ORDER BY nombre ASC
    `;

    conexion.query(sql, function (error, resultado) {

        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las vacunas"
            );
        }

        res.json(resultado);
    });
});

// CREAR
app.post("/api/vacunas", function (req, res) {

    const {
        nombre,
        descripcion,
        dosis,
        fabricante
    } = req.body;

    if (!esObligatorio(nombre)) {
        return res.status(400).json({
            mensaje: "El nombre de la vacuna es obligatorio"
        });
    }

    const sql = `
        INSERT INTO vacunas
        (nombre, descripcion, dosis, fabricante)
        VALUES (?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            descripcion || null,
            dosis || null,
            fabricante || null
        ],
        function (error, resultado) {

            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al registrar la vacuna"
                );
            }

            res.status(201).json({
                mensaje: "Vacuna registrada correctamente",
                id_vacuna: resultado.insertId
            });
        }
    );
});

// ACTUALIZAR
app.put("/api/vacunas/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de vacuna no válido"
        });
    }

    const {
        nombre,
        descripcion,
        dosis,
        fabricante
    } = req.body;

    if (!esObligatorio(nombre)) {
        return res.status(400).json({
            mensaje: "El nombre de la vacuna es obligatorio"
        });
    }

    const sql = `
        UPDATE vacunas
        SET
            nombre = ?,
            descripcion = ?,
            dosis = ?,
            fabricante = ?
        WHERE id_vacuna = ?
    `;

    conexion.query(
        sql,
        [
            nombre.trim(),
            descripcion || null,
            dosis || null,
            fabricante || null,
            id
        ],
        function (error, resultado) {

            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al actualizar la vacuna"
                );
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: "Vacuna no encontrada"
                });
            }

            res.json({
                mensaje: "Vacuna actualizada correctamente"
            });
        }
    );
});

// ELIMINAR
app.delete("/api/vacunas/:id", function (req, res) {

    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de vacuna no válido"
        });
    }

    const sql = `
        DELETE FROM vacunas
        WHERE id_vacuna = ?
    `;

    conexion.query(sql, [id], function (error, resultado) {

        if (error) {

            if (error.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    mensaje: "No se puede eliminar la vacuna porque tiene aplicaciones registradas"
                });
            }

            return responderError(
                res,
                error,
                "Error al eliminar la vacuna"
            );
        }

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensaje: "Vacuna no encontrada"
            });
        }

        res.json({
            mensaje: "Vacuna eliminada correctamente"
        });
    });
});


// CREAR
app.post("/api/vacunaciones", function (req, res) {

    const {
        id_mascota,
        id_vacuna,
        fecha_aplicacion,
        proxima_dosis,
        observaciones
    } = req.body;

    if (
        !esObligatorio(id_mascota) ||
        !esObligatorio(id_vacuna) ||
        !esObligatorio(fecha_aplicacion)
    ) {
        return res.status(400).json({
            mensaje: "Mascota, vacuna y fecha de aplicación son obligatorios"
        });
    }

    const sql = `
        INSERT INTO vacunaciones
        (
            id_mascota,
            id_vacuna,
            fecha_aplicacion,
            proxima_dosis,
            observaciones
        )
        VALUES (?, ?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            id_mascota,
            id_vacuna,
            fecha_aplicacion,
            proxima_dosis || null,
            observaciones || null
        ],
        function (error, resultado) {

            if (error) {

                if (error.code === "ER_NO_REFERENCED_ROW_2") {
                    return res.status(400).json({
                        mensaje: "La mascota o la vacuna no existen"
                    });
                }

                return responderError(
                    res,
                    error,
                    "Error al registrar la vacunación"
                );
            }

            res.status(201).json({
                mensaje: "Vacunación registrada correctamente",
                id_vacunacion: resultado.insertId
            });
        }
    );
});

// ======================================================
// CITAS
// ======================================================

// CONSULTAR CITAS (con filtros opcionales por fecha, id_usuario o estado)
app.get("/api/citas", function (req, res) {
    const { fecha, id_usuario, estado } = req.query;

    let sql = `
        SELECT
            c.id_cita,
            c.fecha_hora,
            DATE_FORMAT(c.fecha_hora, '%Y-%m-%d') AS fecha,
            DATE_FORMAT(c.fecha_hora, '%H:%i') AS hora,
            c.motivo,
            c.estado,
            c.observaciones,
            c.id_mascota,
            m.nombre AS mascota,
            CONCAT(p.nombre, ' ', p.apellido) AS propietario,
            c.id_usuario,
            CONCAT(u.nombre, ' ', u.apellido) AS veterinario
        FROM citas c
        INNER JOIN mascotas m ON c.id_mascota = m.id_mascota
        LEFT JOIN propietarios p ON m.id_propietario = p.id_propietario
        INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
        WHERE 1=1
    `;

    const parametros = [];

    if (esObligatorio(fecha)) {
        sql += ` AND DATE(c.fecha_hora) = ?`;
        parametros.push(String(fecha).trim());
    }

    if (esIdValido(id_usuario)) {
        sql += ` AND c.id_usuario = ?`;
        parametros.push(Number(id_usuario));
    }

    if (esObligatorio(estado)) {
        sql += ` AND c.estado = ?`;
        parametros.push(String(estado).trim());
    }

    sql += ` ORDER BY c.fecha_hora ASC, c.id_cita ASC`;

    conexion.query(sql, parametros, function (error, resultado) {
        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las citas"
            );
        }

        res.json(resultado);
    });
});

// CONSULTAR HORAS OCUPADAS / DISPONIBILIDAD POR FECHA Y VETERINARIO
app.get("/api/citas/disponibilidad", function (req, res) {
    const { fecha, id_usuario } = req.query;

    if (!esObligatorio(fecha)) {
        return res.status(400).json({
            mensaje: "La fecha es obligatoria para consultar disponibilidad"
        });
    }

    let sql = `
        SELECT
            id_cita,
            DATE_FORMAT(fecha_hora, '%H:%i') AS hora,
            id_usuario,
            estado
        FROM citas
        WHERE DATE(fecha_hora) = ?
          AND estado <> 'Cancelada'
    `;

    const parametros = [String(fecha).trim()];

    if (esIdValido(id_usuario)) {
        sql += ` AND id_usuario = ?`;
        parametros.push(Number(id_usuario));
    }

    sql += ` ORDER BY fecha_hora ASC`;

    conexion.query(sql, parametros, function (error, resultado) {
        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar disponibilidad de horarios"
            );
        }

        const horasOcupadas = resultado.map(fila => fila.hora);

        res.json({
            fecha: String(fecha).trim(),
            id_usuario: esIdValido(id_usuario) ? Number(id_usuario) : null,
            horasOcupadas,
            citasOcupadas: resultado
        });
    });
});

// CREAR CITA Y GENERAR TURNO
app.post("/api/citas", function (req, res) {
    const {
        id_mascota,
        id_usuario,
        veterinario_id,
        fecha,
        hora,
        fecha_hora,
        motivo,
        observaciones,
        estado
    } = req.body;

    const idVet = id_usuario || veterinario_id;

    if (
        !esIdValido(id_mascota) ||
        !esIdValido(idVet) ||
        !esObligatorio(motivo)
    ) {
        return res.status(400).json({
            mensaje: "Mascota, veterinario y motivo son obligatorios"
        });
    }

    let fechaHoraSQL = "";
    if (esObligatorio(fecha_hora)) {
        fechaHoraSQL = String(fecha_hora).trim().replace("T", " ");
        if (fechaHoraSQL.length === 16) {
            fechaHoraSQL += ":00";
        }
    } else if (esObligatorio(fecha) && esObligatorio(hora)) {
        const horaLimpia = String(hora).trim().length === 5
            ? `${String(hora).trim()}:00`
            : String(hora).trim();
        fechaHoraSQL = `${String(fecha).trim()} ${horaLimpia}`;
    } else {
        return res.status(400).json({
            mensaje: "Fecha y hora son obligatorias"
        });
    }

    // Evitar doble agendamiento en el mismo veterinario y fecha/hora
    const sqlConflicto = `
        SELECT id_cita
        FROM citas
        WHERE id_usuario = ?
          AND fecha_hora = ?
          AND estado <> 'Cancelada'
        LIMIT 1
    `;

    conexion.query(
        sqlConflicto,
        [Number(idVet), fechaHoraSQL],
        function (errorConflicto, existentes) {
            if (errorConflicto) {
                return responderError(
                    res,
                    errorConflicto,
                    "Error al validar disponibilidad de la cita"
                );
            }

            if (existentes.length > 0) {
                return res.status(409).json({
                    mensaje: "Ese horario ya está ocupado para el veterinario seleccionado"
                });
            }

            const sqlInsert = `
                INSERT INTO citas
                (
                    fecha_hora,
                    motivo,
                    estado,
                    observaciones,
                    id_mascota,
                    id_usuario
                )
                VALUES (?, ?, ?, ?, ?, ?)
            `;

            const estadoFinal = esObligatorio(estado)
                ? String(estado).trim()
                : "Programada";

            conexion.query(
                sqlInsert,
                [
                    fechaHoraSQL,
                    String(motivo).trim(),
                    estadoFinal,
                    esObligatorio(observaciones) ? String(observaciones).trim() : null,
                    Number(id_mascota),
                    Number(idVet)
                ],
                function (error, resultado) {
                    if (error) {
                        if (error.code === "ER_NO_REFERENCED_ROW_2") {
                            return res.status(400).json({
                                mensaje: "La mascota o el veterinario seleccionados no existen"
                            });
                        }

                        return responderError(
                            res,
                            error,
                            "Error al registrar la cita"
                        );
                    }

                    const nuevoId = resultado.insertId;
                    const turnoGenerado = `T-${String(nuevoId).padStart(3, "0")}`;

                    res.status(201).json({
                        mensaje: "Cita agendada y turno generado correctamente",
                        id_cita: nuevoId,
                        turno: turnoGenerado,
                        fecha_hora: fechaHoraSQL,
                        estado: estadoFinal
                    });
                }
            );
        }
    );
});

// ACTUALIZAR ESTADO DE CITA (Confirmar / Cancelar / Atender)
app.patch("/api/citas/:id/estado", function (req, res) {
    const id = req.params.id;
    const { estado } = req.body;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de cita no válido"
        });
    }

    if (!esObligatorio(estado)) {
        return res.status(400).json({
            mensaje: "El estado es obligatorio"
        });
    }

    const sql = `
        UPDATE citas
        SET estado = ?
        WHERE id_cita = ?
    `;

    conexion.query(
        sql,
        [String(estado).trim(), Number(id)],
        function (error, resultado) {
            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al actualizar el estado de la cita"
                );
            }

            if (resultado.affectedRows === 0) {
                return res.status(404).json({
                    mensaje: "Cita no encontrada"
                });
            }

            res.json({
                mensaje: "Estado de la cita actualizado correctamente",
                id_cita: Number(id),
                estado: String(estado).trim()
            });
        }
    );
});

// ======================================================
// FACTURAS
// ======================================================

// CONSULTAR FACTURAS
app.get("/api/facturas", function (req, res) {
    const sql = `
        SELECT
            f.id_factura,
            CONCAT(p.nombre, ' ', p.apellido) AS cliente,
            f.fecha,
            f.subtotal,
            f.impuesto,
            f.total,
            f.estado
        FROM facturas f
        INNER JOIN propietarios p
            ON f.id_propietario = p.id_propietario
        ORDER BY f.id_factura DESC
    `;

    conexion.query(sql, function (error, resultado) {
        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las facturas"
            );
        }

        res.json(resultado);
    });
});

// CREAR FACTURA + DETALLES
function normalizarFechaMySQL(fecha) {
    const str = String(fecha || "").trim();
    const matchBarra = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchBarra) {
        const [, dia, mes, anio] = matchBarra;
        return `${anio}-${mes}-${dia}`;
    }
    return str;
}

// CREAR FACTURA + DETALLES
app.post("/api/facturas", function (req, res) {
    const {
        id_propietario,
        fecha,
        subtotal,
        impuesto,
        total,
        estado,
        detalles
    } = req.body;

    if (!esIdValido(id_propietario) || !esObligatorio(fecha)) {
        return res.status(400).json({
            mensaje: "Propietario y fecha son obligatorios"
        });
    }

    if (!Array.isArray(detalles) || detalles.length === 0) {
        return res.status(400).json({
            mensaje: "Debe agregar al menos un detalle a la factura"
        });
    }

    const fechaSQL = normalizarFechaMySQL(fecha);

    const sqlFactura = `
        INSERT INTO facturas
        (
            id_propietario,
            fecha,
            subtotal,
            impuesto,
            total,
            estado
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    conexion.query(
        sqlFactura,
        [
            Number(id_propietario),
            fechaSQL,
            Number(subtotal) || 0,
            Number(impuesto) || 0,
            Number(total) || 0,
            estado || "pendiente"
        ],
        function (error, resultado) {
            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al guardar la factura"
                );
            }

            const idFactura = resultado.insertId;

            const sqlDetalle = `
                INSERT INTO detalle_factura
                (
                    id_factura,
                    descripcion,
                    cantidad,
                    precio_unitario,
                    subtotal
                )
                VALUES ?
            `;

            const valoresDetalles = detalles.map(function (d) {
                return [
                    idFactura,
                    String(d.descripcion || "").trim(),
                    Number(d.cantidad) || 1,
                    Number(d.precio) || 0,
                    Number(d.subtotal) || 0
                ];
            });

            conexion.query(sqlDetalle, [valoresDetalles], function (errorDetalle) {
                if (errorDetalle) {
                    return responderError(
                        res,
                        errorDetalle,
                        "La factura se creó, pero hubo un error al guardar los detalles"
                    );
                }

                res.status(201).json({
                    mensaje: "Factura registrada correctamente",
                    id_factura: idFactura
                });
            });
        }
    );
});

// REGISTRAR LLEGADA Y GENERAR TURNO
app.patch("/api/citas/:id/turno", function (req, res) {
    const id = req.params.id;

    if (!esIdValido(id)) {
        return res.status(400).json({
            mensaje: "ID de cita no válido"
        });
    }

    const sqlBuscar = `
        SELECT id_cita, fecha_hora, estado, observaciones
        FROM citas
        WHERE id_cita = ?
        LIMIT 1
    `;

    conexion.query(sqlBuscar, [Number(id)], function (error, filas) {
        if (error) {
            return responderError(res, error, "Error al consultar la cita");
        }
        if (filas.length === 0) {
            return res.status(404).json({ mensaje: "Cita no encontrada" });
        }

        const cita = filas[0];
        if (cita.estado === "Cancelada") {
            return res.status(400).json({ mensaje: "No se puede dar turno a una cita cancelada" });
        }

        const turno = `T-${String(cita.id_cita).padStart(3, "0")}`;
        const horaLlegada = new Date().toTimeString().slice(0, 5);
        const marcaTurno = `[Turno ${turno} · Llegada ${horaLlegada}]`;

        const obsActual = cita.observaciones || "";
        const nuevasObs = obsActual.includes("Turno ")
            ? obsActual
            : `${marcaTurno} ${obsActual}`.trim().slice(0, 250);

        conexion.query(
            "UPDATE citas SET observaciones = ? WHERE id_cita = ?",
            [nuevasObs, Number(id)],
            function (errorUpdate) {
                if (errorUpdate) {
                    return responderError(res, errorUpdate, "Error al asignar el turno");
                }

                res.json({
                    mensaje: "Llegada registrada y turno asignado",
                    id_cita: Number(id),
                    turno,
                    hora_llegada: horaLlegada,
                    fecha_hora_agendada: cita.fecha_hora,
                    observaciones: nuevasObs
                });
            }
        );
    });
});
// ======================================================
// HISTORIAS CLÍNICAS
// ======================================================

// CONSULTAR TODAS
app.get("/api/historias-clinicas", function (req, res) {
    const sql = `
        SELECT
            h.id_historia,
            h.fecha,
            h.motivo_consulta,
            h.diagnostico,
            h.tratamiento,
            h.observaciones,
            h.id_mascota,
            m.nombre AS mascota,
            h.id_usuario,
            CONCAT(u.nombre, ' ', u.apellido) AS veterinario
        FROM historias_clinicas h
        INNER JOIN mascotas m ON h.id_mascota = m.id_mascota
        INNER JOIN usuarios u ON h.id_usuario = u.id_usuario
        ORDER BY h.fecha DESC, h.id_historia DESC
    `;

    conexion.query(sql, function (error, resultado) {
        if (error) {
            return responderError(res, error, "Error al consultar las historias clínicas");
        }
        res.json(resultado);
    });
});

// CREAR HISTORIA CLÍNICA
app.post("/api/historias-clinicas", function (req, res) {
    const {
        fecha,
        motivo_consulta,
        diagnostico,
        tratamiento,
        observaciones,
        id_mascota,
        id_usuario
    } = req.body;

    if (!esIdValido(id_mascota) || !esIdValido(id_usuario) || !esObligatorio(fecha) || !esObligatorio(motivo_consulta)) {
        return res.status(400).json({
            mensaje: "Mascota, veterinario, fecha y motivo de consulta son obligatorios"
        });
    }

    const sql = `
        INSERT INTO historias_clinicas
        (fecha, motivo_consulta, diagnostico, tratamiento, observaciones, id_mascota, id_usuario)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    conexion.query(
        sql,
        [
            String(fecha).trim(),
            String(motivo_consulta).trim(),
            diagnostico || null,
            tratamiento || null,
            observaciones || null,
            Number(id_mascota),
            Number(id_usuario)
        ],
        function (error, resultado) {
            if (error) {
                return responderError(res, error, "Error al registrar la historia clínica");
            }
            res.status(201).json({
                mensaje: "Historia clínica registrada correctamente",
                id_historia: resultado.insertId
            });
        }
    );
});

// ACTUALIZAR HISTORIA CLÍNICA
app.put("/api/historias-clinicas/:id", function (req, res) {
    const id = req.params.id;
    if (!esIdValido(id)) {
        return res.status(400).json({ mensaje: "ID de historia no válido" });
    }

    const {
        fecha,
        motivo_consulta,
        diagnostico,
        tratamiento,
        observaciones,
        id_mascota,
        id_usuario
    } = req.body;

    const sql = `
        UPDATE historias_clinicas
        SET fecha = ?, motivo_consulta = ?, diagnostico = ?, tratamiento = ?, observaciones = ?, id_mascota = ?, id_usuario = ?
        WHERE id_historia = ?
    `;

    conexion.query(
        sql,
        [
            String(fecha).trim(),
            String(motivo_consulta).trim(),
            diagnostico || null,
            tratamiento || null,
            observaciones || null,
            Number(id_mascota),
            Number(id_usuario),
            Number(id)
        ],
        function (error, resultado) {
            if (error) {
                return responderError(res, error, "Error al actualizar la historia clínica");
            }
            if (resultado.affectedRows === 0) {
                return res.status(404).json({ mensaje: "Historia clínica no encontrada" });
            }
            res.json({ mensaje: "Historia clínica actualizada correctamente" });
        }
    );
});

// ELIMINAR HISTORIA CLÍNICA
app.delete("/api/historias-clinicas/:id", function (req, res) {
    const id = req.params.id;
    if (!esIdValido(id)) {
        return res.status(400).json({ mensaje: "ID de historia no válido" });
    }

    conexion.query("DELETE FROM historias_clinicas WHERE id_historia = ?", [Number(id)], function (error, resultado) {
        if (error) {
            return responderError(res, error, "Error al eliminar la historia clínica");
        }
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensaje: "Historia clínica no encontrada" });
        }
        res.json({ mensaje: "Historia clínica eliminada correctamente" });
    });
});

// ======================================================
// INICIO DEL SERVIDOR
// ======================================================

app.listen(PORT, function () {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

// ======================================================
// FACTURAS
// ======================================================

// CONSULTAR FACTURAS
app.get("/api/facturas", function (req, res) {
    const sql = `
        SELECT
            f.id_factura,
            CONCAT(p.nombre, ' ', p.apellido) AS cliente,
            f.fecha,
            f.subtotal,
            f.impuesto,
            f.total,
            f.estado
        FROM facturas f
        INNER JOIN propietarios p
            ON f.id_propietario = p.id_propietario
        ORDER BY f.id_factura DESC
    `;

    conexion.query(sql, function (error, resultado) {
        if (error) {
            return responderError(
                res,
                error,
                "Error al consultar las facturas"
            );
        }

        res.json(resultado);
    });
});

// CREAR FACTURA + DETALLES
function normalizarFechaMySQL(fecha) {
    const str = String(fecha || "").trim();
    const matchBarra = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchBarra) {
        const [, dia, mes, anio] = matchBarra;
        return `${anio}-${mes}-${dia}`;
    }
    return str;
}

// CREAR FACTURA + DETALLES
app.post("/api/facturas", function (req, res) {
    const {
        id_propietario,
        fecha,
        subtotal,
        impuesto,
        total,
        estado,
        detalles
    } = req.body;

    if (!esIdValido(id_propietario) || !esObligatorio(fecha)) {
        return res.status(400).json({
            mensaje: "Propietario y fecha son obligatorios"
        });
    }

    if (!Array.isArray(detalles) || detalles.length === 0) {
        return res.status(400).json({
            mensaje: "Debe agregar al menos un detalle a la factura"
        });
    }

    const fechaSQL = normalizarFechaMySQL(fecha);

    const sqlFactura = `
        INSERT INTO facturas
        (
            id_propietario,
            fecha,
            subtotal,
            impuesto,
            total,
            estado
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    conexion.query(
        sqlFactura,
        [
            Number(id_propietario),
            fechaSQL,
            Number(subtotal) || 0,
            Number(impuesto) || 0,
            Number(total) || 0,
            estado || "pendiente"
        ],
        function (error, resultado) {
            if (error) {
                return responderError(
                    res,
                    error,
                    "Error al guardar la factura"
                );
            }

            const idFactura = resultado.insertId;

            const sqlDetalle = `
                INSERT INTO detalle_factura
                (
                    id_factura,
                    descripcion,
                    cantidad,
                    precio_unitario,
                    subtotal
                )
                VALUES ?
            `;

            const valoresDetalles = detalles.map(function (d) {
                return [
                    idFactura,
                    String(d.descripcion || "").trim(),
                    Number(d.cantidad) || 1,
                    Number(d.precio) || 0,
                    Number(d.subtotal) || 0
                ];
            });

            conexion.query(sqlDetalle, [valoresDetalles], function (errorDetalle) {
                if (errorDetalle) {
                    return responderError(
                        res,
                        errorDetalle,
                        "La factura se creó, pero hubo un error al guardar los detalles"
                    );
                }

                res.status(201).json({
                    mensaje: "Factura registrada correctamente",
                    id_factura: idFactura
                });
            });
        }
    );
});