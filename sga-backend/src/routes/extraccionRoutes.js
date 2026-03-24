/**
 * Módulo de rutas de extracciones
 * Define los endpoints para el registro de extracciones de productos
 * Todas las rutas requieren autenticación mediante token JWT
 * @module routes/extraccionRoutes
 */

const express = require('express');
const router = express.Router();
const { registrarExtraccion, getPendientesByRuta } = require('../controllers/extraccionController');
const { verificarToken } = require('../middleware/auth');

// ==================== MIDDLEWARE DE AUTENTICACIÓN ====================
// Aplica verificación de token a todas las rutas de este módulo
router.use(verificarToken);

// ==================== RUTAS DE EXTRACCIONES ====================

/**
 * @route POST /api/extracciones/registrar
 * @description Registra una extracción de producto en una ruta activa
 * @access Protegido (requiere token JWT - el controlador verifica permisos del operario)
 * @header Authorization: Bearer <token>
 * @body {number} ruta_detalle_id - ID del detalle de ruta
 * @body {number} cantidad_extraida - Cantidad a extraer
 * @body {number} usuario_id - ID del operario que extrae
 */
router.post('/registrar', registrarExtraccion);

/**
 * @route GET /api/extracciones/pendientes/:ruta_id
 * @description Obtiene los productos pendientes de extraer en una ruta
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 * @param {number} ruta_id - ID de la ruta
 */
router.get('/pendientes/:ruta_id', getPendientesByRuta);

module.exports = router;