/**
 * Módulo de rutas de usuarios
 * Define endpoints para la gestión de usuarios (operarios, supervisores)
 * Implementa control de acceso basado en roles y propiedad de recursos
 * @module routes/usuarioRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getUsuarios,
    getUsuariosByRol,
    crearUsuario,
    actualizarUsuario,
    eliminarUsuario,
    cambiarPassword
} = require('../controllers/usuarioController');
const { 
    verificarToken, 
    verificarRol,
    verificarPropietario 
} = require('../middleware/auth');

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
// Aplica verificación de token a todas las rutas de este módulo
router.use(verificarToken);

// ==================== RUTAS DE CONSULTA ====================

/**
 * @route GET /api/usuarios
 * @description Obtiene todos los usuarios con opción de filtrar por rol
 * @access Restringido (solo root y supervisor)
 * @header Authorization: Bearer <token>
 * @query {string} rol - Opcional: Filtro por nombre de rol (supervisor/operario)
 */
router.get('/', verificarRol(['root', 'supervisor']), getUsuarios);

/**
 * @route GET /api/usuarios/rol/:rol
 * @description Obtiene usuarios filtrados por rol (útil para selects en frontend)
 * @access Restringido (solo root y supervisor)
 * @header Authorization: Bearer <token>
 * @param {string} rol - Nombre del rol (supervisor/operario)
 */
router.get('/rol/:rol', verificarRol(['root', 'supervisor']), getUsuariosByRol);

// ==================== RUTAS DE CREACIÓN ====================

/**
 * @route POST /api/usuarios
 * @description Crea un nuevo usuario (supervisor u operario)
 * @access Restringido (solo root y supervisor)
 * @header Authorization: Bearer <token>
 * @body {string} username - Nombre de usuario único
 * @body {string} password - Contraseña en texto plano
 * @body {string} nombre_completo - Nombre completo
 * @body {string} email - Correo electrónico
 * @body {string} rol - Rol a asignar (supervisor/operario)
 * @body {number} creado_por_id - ID del usuario que realiza la creación
 */
router.post('/', verificarRol(['root', 'supervisor']), crearUsuario);

// ==================== RUTAS DE MODIFICACIÓN ====================

/**
 * @route PUT /api/usuarios/:id
 * @description Actualiza datos de un usuario existente
 * @access Condicional: propietario, root o supervisor (con restricciones)
 * @header Authorization: Bearer <token>
 * @param {number} id - ID del usuario a actualizar
 * @body {string} nombre_completo - Nombre actualizado
 * @body {string} email - Email actualizado
 * @body {boolean} activo - Estado de activación
 * @body {number} modificado_por_id - ID del usuario que realiza la modificación
 */
router.put('/:id', verificarPropietario(), actualizarUsuario);

// ==================== RUTAS DE ELIMINACIÓN ====================

/**
 * @route DELETE /api/usuarios/:id
 * @description Elimina (desactiva) un usuario
 * @access Restringido (solo root o supervisor)
 * @header Authorization: Bearer <token>
 * @param {number} id - ID del usuario a eliminar
 * @body {number} eliminado_por_id - ID del usuario que realiza la eliminación
 */
router.delete('/:id', verificarRol(['root', 'supervisor']), eliminarUsuario);

// ==================== RUTAS DE SEGURIDAD ====================

/**
 * @route PUT /api/usuarios/:id/password
 * @description Cambia la contraseña de un usuario
 * @access Condicional: propietario o root
 * @header Authorization: Bearer <token>
 * @param {number} id - ID del usuario
 * @body {string} password_actual - Contraseña actual (requerida excepto para root)
 * @body {string} password_nueva - Nueva contraseña
 * @body {number} usuario_id - ID del usuario que realiza el cambio
 */
router.put('/:id/password', verificarPropietario(), cambiarPassword);

module.exports = router;