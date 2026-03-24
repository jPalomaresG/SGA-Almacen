/**
 * Módulo de rutas de labores (pedidos)
 * Define los endpoints para la gestión del ciclo de vida de labores
 * Todas las rutas requieren autenticación mediante token JWT
 * @module routes/laborRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getLabores,
    crearLabor,
    asignarLabor,
    completarLabor
} = require('../controllers/laborController');
const { verificarToken } = require('../middleware/auth');

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
// Aplica verificación de token a todas las rutas de este módulo
router.use(verificarToken);

// ==================== RUTAS DE LABORES ====================

/**
 * @route GET /api/labores
 * @description Obtiene todas las labores con información agregada de productos y rutas
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 */
router.get('/', getLabores);

/**
 * @route POST /api/labores
 * @description Crea una nueva labor desde el carrito, descuenta stock automáticamente
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 * @body {Array} productos - Lista de productos con {producto_id, cantidad}
 * @body {number} creado_por - ID del usuario que crea la labor
 */
router.post('/', crearLabor);

/**
 * @route POST /api/labores/asignar
 * @description Asigna una labor pendiente a un operario, creando una ruta asociada
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 * @body {number} labor_id - ID de la labor a asignar
 * @body {number} operario_id - ID del operario asignado
 * @body {number} supervisor_id - ID del supervisor que realiza la asignación
 */
router.post('/asignar', asignarLabor);

/**
 * @route PUT /api/labores/:labor_id/completar
 * @description Marca una labor como completada
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 * @param {number} labor_id - ID de la labor a completar
 */
router.put('/:labor_id/completar', completarLabor);

module.exports = router;