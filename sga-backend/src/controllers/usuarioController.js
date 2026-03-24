/**
 * Módulo de controlador de usuarios
 * Gestiona el ciclo de vida de usuarios (operarios, supervisores)
 * Implementa control de permisos basado en roles y auditoría mediante logs
 */

const db = require('../config/db');
const bcrypt = require('bcryptjs');

/**
 * Hashea una contraseña usando bcrypt
 * @param {string} password - Contraseña en texto plano
 * @returns {string} Contraseña hasheada
 */
const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
};

/**
 * Obtiene todos los usuarios con opción de filtrar por rol
 * @route GET /api/usuarios
 * @param {string} rol - Opcional: Filtro por nombre de rol (supervisor/operario)
 * @returns {Array} Lista de usuarios con datos de rol y actividad
 */
const getUsuarios = async (req, res) => {
    try {
        const { rol } = req.query;

        let query = `
            SELECT 
                u.id,
                u.username,
                u.nombre_completo,
                u.email,
                r.nombre AS rol,
                u.activo,
                u.ultimo_acceso,
                u.created_at
            FROM usuarios u
            JOIN roles r ON u.rol_id = r.id
            WHERE 1=1
        `;
        
        const params = [];
        
        if (rol) {
            query += ` AND r.nombre = ?`;
            params.push(rol);
        }
        
        query += ` ORDER BY u.nombre_completo`;
        
        const [rows] = await db.query(query, params);
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
};

/**
 * Obtiene usuarios filtrados por rol (útil para selects en frontend)
 * @route GET /api/usuarios/rol/:rol
 * @param {string} rol - Nombre del rol (supervisor/operario)
 * @returns {Array} Usuarios activos del rol especificado
 */
const getUsuariosByRol = async (req, res) => {
    try {
        const { rol } = req.params;
        
        const [rows] = await db.query(
            `SELECT u.id, u.username, u.nombre_completo
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             WHERE r.nombre = ? AND u.activo = 1
             ORDER BY u.nombre_completo`,
            [rol]
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener usuarios por rol:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
};

/**
 * Crea un nuevo usuario (supervisor u operario)
 * Implementa control de permisos según rol del creador
 * @route POST /api/usuarios
 * @body {string} username - Nombre de usuario único
 * @body {string} password - Contraseña en texto plano (se hashea automáticamente)
 * @body {string} nombre_completo - Nombre completo del usuario
 * @body {string} email - Correo electrónico
 * @body {string} rol - Rol a asignar (supervisor/operario)
 * @body {number} creado_por_id - ID del usuario que realiza la creación
 */
const crearUsuario = async (req, res) => {
    try {
        const { 
            username, 
            password, 
            nombre_completo, 
            email, 
            rol,
            creado_por_id
        } = req.body;

        if (!username || !password || !nombre_completo || !rol || !creado_por_id) {
            return res.status(400).json({ 
                error: 'Faltan campos requeridos' 
            });
        }

        // Verificar permisos del creador
        const [creadorRows] = await db.query(
            'SELECT rol_id FROM usuarios WHERE id = ? AND activo = 1',
            [creado_por_id]
        );

        if (creadorRows.length === 0) {
            return res.status(404).json({ error: 'Usuario creador no encontrado' });
        }

        const creadorRolId = creadorRows[0].rol_id;
        
        let rolId;

        // Control de permisos basado en jerarquía de roles
        if (rol === 'supervisor') {
            rolId = 2;
            // Solo root (rol_id=1) puede crear supervisores
            if (creadorRolId !== 1) {
                return res.status(403).json({ 
                    error: 'No tienes permiso para crear supervisores' 
                });
            }

        } else if (rol === 'operario') {
            rolId = 3;
            // Supervisores y root pueden crear operarios
            if (![1,2].includes(creadorRolId)) {
                return res.status(403).json({ 
                    error: 'No tienes permiso para crear operarios' 
                });
            }

        } else {
            return res.status(400).json({ 
                error: 'Rol no válido. Debe ser supervisor u operario' 
            });
        }

        // Verificar que el username no exista
        const [existenteRows] = await db.query(
            'SELECT id FROM usuarios WHERE username = ?',
            [username]
        );

        if (existenteRows.length > 0) {
            return res.status(400).json({ 
                error: 'El nombre de usuario ya existe' 
            });
        }

        //  HASHEAR CONTRASEÑA - Seguridad de credenciales
        const hashedPassword = await hashPassword(password);

        // Insertar usuario
        const [result] = await db.query(
            `INSERT INTO usuarios 
             (username, password_hash, nombre_completo, email, rol_id, activo)
             VALUES (?, ?, ?, ?, ?, 1)`,
            [username, hashedPassword, nombre_completo, email, rolId]
        );

        // Registrar acción en logs de auditoría
        await db.query(
            `INSERT INTO logs_actividad (usuario_id, accion, tabla_afectada, registro_id)
             VALUES (?, 'CREAR', 'usuarios', ?)`,
            [creado_por_id, result.insertId]
        );

        res.status(201).json({
            message: `Usuario ${rol} creado correctamente`,
            usuario_id: result.insertId,
            username: username,
            rol: rol
        });

    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error al crear usuario' });
    }
};

/**
 * Actualiza datos de un usuario existente
 * @route PUT /api/usuarios/:id
 * @param {number} id - ID del usuario a actualizar
 * @body {string} nombre_completo - Nombre actualizado
 * @body {string} email - Email actualizado
 * @body {boolean} activo - Estado de activación
 * @body {number} modificado_por_id - ID del usuario que realiza la modificación
 */
const actualizarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre_completo, email, activo, modificado_por_id } = req.body;

        const [modificadorRows] = await db.query(
            'SELECT rol_id FROM usuarios WHERE id = ? AND activo = 1',
            [modificado_por_id]
        );

        if (modificadorRows.length === 0) {
            return res.status(404).json({ error: 'Usuario modificador no encontrado' });
        }

        const [usuarioRows] = await db.query(
            'SELECT rol_id FROM usuarios WHERE id = ?',
            [id]
        );

        if (usuarioRows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Control de permisos: solo root puede modificar supervisores
        if (usuarioRows[0].rol_id === 2 && modificadorRows[0].rol_id !== 1) {
            return res.status(403).json({ 
                error: 'No tienes permiso para modificar supervisores' 
            });
        }

        const [result] = await db.query(
            `UPDATE usuarios 
             SET nombre_completo = ?, email = ?, activo = ?
             WHERE id = ?`,
            [nombre_completo, email, activo, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Registrar modificación en logs
        await db.query(
            `INSERT INTO logs_actividad (usuario_id, accion, tabla_afectada, registro_id)
             VALUES (?, 'ACTUALIZAR', 'usuarios', ?)`,
            [modificado_por_id, id]
        );

        res.json({
            message: 'Usuario actualizado correctamente',
            usuario_id: id
        });

    } catch (error) {
        console.error('Error al actualizar usuario:', error);
        res.status(500).json({ error: 'Error al actualizar usuario' });
    }
};

/**
 * Elimina (desactiva) un usuario
 * @route DELETE /api/usuarios/:id
 * @param {number} id - ID del usuario a eliminar
 * @body {number} eliminado_por_id - ID del usuario que realiza la eliminación
 */
const eliminarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        const { eliminado_por_id } = req.body;

        // Proteger al usuario root principal (id=1) de eliminación
        if (id == 1) {
            return res.status(400).json({ 
                error: 'No se puede eliminar el usuario root principal' 
            });
        }

        const [eliminadorRows] = await db.query(
            'SELECT rol_id FROM usuarios WHERE id = ? AND activo = 1',
            [eliminado_por_id]
        );

        if (eliminadorRows.length === 0) {
            return res.status(404).json({ error: 'Usuario eliminador no encontrado' });
        }

        const [usuarioRows] = await db.query(
            'SELECT rol_id FROM usuarios WHERE id = ?',
            [id]
        );

        if (usuarioRows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Control de permisos: solo root puede eliminar supervisores
        if (usuarioRows[0].rol_id === 2 && eliminadorRows[0].rol_id !== 1) {
            return res.status(403).json({ 
                error: 'No tienes permiso para eliminar supervisores' 
            });
        }

        // Soft delete: desactivar usuario en lugar de eliminar físicamente
        const [result] = await db.query(
            'UPDATE usuarios SET activo = 0 WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        await db.query(
            `INSERT INTO logs_actividad (usuario_id, accion, tabla_afectada, registro_id)
             VALUES (?, 'ELIMINAR', 'usuarios', ?)`,
            [eliminado_por_id, id]
        );

        res.json({
            message: 'Usuario desactivado correctamente',
            usuario_id: id
        });

    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({ error: 'Error al eliminar usuario' });
    }
};

/**
 * Cambia la contraseña de un usuario
 * @route PUT /api/usuarios/:id/password
 * @param {number} id - ID del usuario
 * @body {string} password_actual - Contraseña actual (requerida excepto para root)
 * @body {string} password_nueva - Nueva contraseña
 * @body {number} usuario_id - ID del usuario que realiza el cambio
 */
const cambiarPassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { password_actual, password_nueva, usuario_id } = req.body;

        const [usuarioRows] = await db.query(
            'SELECT rol_id, password_hash FROM usuarios WHERE id = ? AND activo = 1',
            [id]
        );

        if (usuarioRows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // Verificar contraseña actual (excepto si es root cambiando su propia contraseña)
        if (usuario_id != 1) {
            const passwordCorrecta = await bcrypt.compare(
                password_actual,
                usuarioRows[0].password_hash
            );

            if (!passwordCorrecta) {
                return res.status(401).json({ error: 'Contraseña actual incorrecta' });
            }
        }

        // Hashear nueva contraseña
        const hashedPassword = await hashPassword(password_nueva);

        await db.query(
            'UPDATE usuarios SET password_hash = ? WHERE id = ?',
            [hashedPassword, id]
        );

        // Registrar cambio en logs
        await db.query(
            `INSERT INTO logs_actividad (usuario_id, accion, tabla_afectada, registro_id)
             VALUES (?, 'CAMBIAR_PASSWORD', 'usuarios', ?)`,
            [usuario_id, id]
        );

        res.json({
            message: 'Contraseña actualizada correctamente'
        });

    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ error: 'Error al cambiar contraseña' });
    }
};

module.exports = {
    getUsuarios,
    getUsuariosByRol,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario,
    cambiarPassword
};