/**
 * Módulo de rutas de productos
 * Define endpoints para consulta y gestión del catálogo de productos y stock
 * @module routes/productoRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getAllProductos, 
    getProductoById,
    getProductosPublicos,
    crearProducto,
    actualizarProducto,
    actualizarStock,
    getUbicaciones  // <-- IMPORTANTE: esta función debe estar importada
} = require('../controllers/productoController');
const { verificarToken } = require('../middleware/auth');

// ==================== RUTAS PÚBLICAS ====================
// No requieren autenticación - para consumo desde portal público

/**
 * @route GET /api/productos/publicos
 * @description Obtiene productos disponibles para el público (solo con stock > 0)
 * @access Público (sin autenticación)
 */
router.get('/publicos', getProductosPublicos);

// ==================== RUTAS PROTEGIDAS ====================
// Requieren autenticación mediante token JWT

/**
 * @route GET /api/productos
 * @description Obtiene todos los productos para administración (con stock por ubicación)
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 */
router.get('/', verificarToken, getAllProductos);

/**
 * @route GET /api/productos/:id
 * @description Busca un producto por ID numérico o código QR
 * @access Protegido (requiere token JWT)
 * @header Authorization: Bearer <token>
 * @param {string|number} id - ID numérico o código QR de 4 dígitos
 */
router.get('/:id', verificarToken, getProductoById);

// ==================== RUTAS DE GESTIÓN DE STOCK ====================
// Requieren autenticación - para stock manager y supervisores

/**
 * @route POST /api/productos
 * @description Crea un nuevo producto con su stock inicial
 * @access Protegido (requiere token JWT - rol stock_manager/supervisor/root)
 * @header Authorization: Bearer <token>
 */
router.post('/', verificarToken, crearProducto);

/**
 * @route PUT /api/productos/:id
 * @description Actualiza datos de un producto existente
 * @access Protegido (requiere token JWT - rol stock_manager/supervisor/root)
 * @header Authorization: Bearer <token>
 * @param {number} id - ID del producto a actualizar
 */
router.put('/:id', verificarToken, actualizarProducto);

/**
 * @route PUT /api/productos/stock/actualizar
 * @description Actualiza el stock de un producto en una ubicación específica
 * @access Protegido (requiere token JWT - rol stock_manager/supervisor/root)
 * @header Authorization: Bearer <token>
 * @body {number} producto_id - ID del producto
 * @body {number} ubicacion_id - ID de la ubicación
 * @body {number} cantidad - Nueva cantidad
 * @body {number} stock_minimo - Nuevo stock mínimo (opcional)
 */
router.put('/stock/actualizar', verificarToken, actualizarStock);

/**
 * @route GET /api/productos/ubicaciones/todas
 * @description Obtiene todas las ubicaciones disponibles para stock
 * @access Protegido (requiere token JWT - rol stock_manager/supervisor/root)
 * @header Authorization: Bearer <token>
 */
router.get('/ubicaciones/todas', verificarToken, getUbicaciones);  // <-- DEBE ESTAR ESTA LÍNEA

module.exports = router;