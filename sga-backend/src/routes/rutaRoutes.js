/**
 * Módulo de rutas de rutas de picking
 * Define endpoints para gestión de rutas asignadas a operarios
 * Todas las rutas requieren autenticación, con controles de acceso por rol
 * @module routes/rutaRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getRutasActivas,
    getRutasByOperario,
    getRutaDetalle,
    crearRuta,
    actualizarEstadoRuta 
} = require('../controllers/rutaController');
const { verificarToken, verificarRol } = require('../middleware/auth');

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
// Aplica verificación de token a todas las rutas de este módulo
router.use(verificarToken);

// ==================== RUTAS DE RUTAS ====================

/**
 * @route GET /api/rutas/activas
 * @description Obtiene todas las rutas activas (pendientes o en curso) para supervisores
 * @access Restringido (solo root y supervisor)
 * @header Authorization: Bearer <token>
 */
router.get('/activas', verificarRol(['root', 'supervisor']), getRutasActivas);

/**
 * @route GET /api/rutas/operario/:operario_id
 * @description Obtiene rutas asignadas a un operario específico
 * @access Condicional: el propio operario, supervisor o root
 * @header Authorization: Bearer <token>
 * @param {number} operario_id - ID del operario
 */
router.get('/operario/:operario_id', (req, res, next) => {
    // Permitir si es el propio operario o root/supervisor
    if (req.usuario.id == req.params.operario_id || ['root', 'supervisor'].includes(req.usuario.rol)) {
        return next();
    }
    return res.status(403).json({ error: 'No autorizado' });
}, getRutasByOperario);

/**
 * @route GET /api/rutas/:ruta_id
 * @description Obtiene información detallada de una ruta específica
 * @access Accesible por el operario asignado y supervisores (controlado en controlador)
 * @header Authorization: Bearer <token>
 * @param {number} ruta_id - ID de la ruta
 */
router.get('/:ruta_id', getRutaDetalle);

/**
 * @route POST /api/rutas
 * @description Crea una nueva ruta para un operario
 * @access Restringido (solo root y supervisor)
 * @header Authorization: Bearer <token>
 * @body {number} labor_id - ID de la labor asociada
 * @body {number} operario_id - ID del operario asignado
 * @body {number} supervisor_id - ID del supervisor que crea
 * @body {Array} productos - Lista de productos con ubicaciones
 */
router.post('/', verificarRol(['root', 'supervisor']), crearRuta);

/**
 * @route PUT /api/rutas/:ruta_id/estado
 * @description Actualiza el estado de una ruta (pendiente → en_curso → completada)
 * @access Accesible por el operario asignado o supervisor (controlado en controlador)
 * @header Authorization: Bearer <token>
 * @param {number} ruta_id - ID de la ruta
 * @body {string} estado - Nuevo estado (en_curso, completada, cancelada)
 */
router.put('/:ruta_id/estado', actualizarEstadoRuta);

module.exports = router;