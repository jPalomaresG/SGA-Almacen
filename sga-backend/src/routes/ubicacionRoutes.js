/**
 * Módulo de rutas de ubicaciones (Pick-in)
 * Define endpoints para la gestión de ubicaciones de almacenamiento
 * Todas las rutas requieren autenticación y roles específicos de gestión
 * @module routes/ubicacionRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getUbicaciones,
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion
} = require('../controllers/ubicacionController');
const { verificarToken, verificarRol } = require('../middleware/auth');

// ==================== MIDDLEWARE DE AUTENTICACIÓN Y AUTORIZACIÓN ====================
// Aplica verificación de token a todas las rutas de este módulo
router.use(verificarToken);

// Aplica verificación de rol - solo usuarios con permisos de gestión pueden acceder
// Roles permitidos: root (superadministrador), supervisor, stock_manager (gestor de stock)
router.use(verificarRol(['root', 'supervisor', 'stock_manager']));

// ==================== RUTAS DE UBICACIONES ====================

/**
 * @route GET /api/ubicaciones
 * @description Obtiene todas las ubicaciones activas
 * @access Restringido (root, supervisor, stock_manager)
 * @header Authorization: Bearer <token>
 */
router.get('/', getUbicaciones);

/**
 * @route POST /api/ubicaciones
 * @description Crea una nueva ubicación con formato PICK-XXX
 * @access Restringido (root, supervisor, stock_manager)
 * @header Authorization: Bearer <token>
 * @body {string} codigo - Código con formato PICK-XXX (ej: PICK-001)
 * @body {string} zona - Zona de almacenamiento
 * @body {string} pasillo - Número o nombre del pasillo
 * @body {string} estante - Identificador del estante
 * @body {string} nivel - Nivel dentro del estante
 * @body {string} descripcion - Descripción adicional (opcional)
 */
router.post('/', crearUbicacion);

/**
 * @route PUT /api/ubicaciones/:id
 * @description Actualiza los datos de una ubicación existente
 * @access Restringido (root, supervisor, stock_manager)
 * @header Authorization: Bearer <token>
 * @param {number} id - ID de la ubicación a actualizar
 */
router.put('/:id', actualizarUbicacion);

/**
 * @route DELETE /api/ubicaciones/:id
 * @description Elimina (desactiva) una ubicación si no tiene productos asignados
 * @access Restringido (root, supervisor, stock_manager)
 * @header Authorization: Bearer <token>
 * @param {number} id - ID de la ubicación a eliminar
 */
router.delete('/:id', eliminarUbicacion);

module.exports = router;