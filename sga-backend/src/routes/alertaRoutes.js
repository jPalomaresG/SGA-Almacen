/**
 * Módulo de rutas de alertas
 * Define los endpoints para la gestión de alertas del sistema
 * @module routes/alertaRoutes
 */

const express = require('express');
const router = express.Router();
const { 
    getAlertasPendientes,
    crearAlerta,
    marcarAlertaLeida,
    crearReaprovisionamiento,
    getEstadisticasAlertas
} = require('../controllers/alertaController');

// ==================== RUTAS DE ALERTAS ====================

/**
 * @route GET /api/alertas/pendientes
 * @description Obtiene todas las alertas no leídas
 * @access Público (sin autenticación explícita - puede requerir token según configuración)
 */
router.get('/pendientes', getAlertasPendientes);

/**
 * @route GET /api/alertas/estadisticas
 * @description Obtiene estadísticas agregadas de alertas por tipo
 * @access Público (sin autenticación explícita)
 */
router.get('/estadisticas', getEstadisticasAlertas);

/**
 * @route POST /api/alertas
 * @description Crea una alerta genérica en el sistema
 * @access Público (requiere datos válidos)
 */
router.post('/', crearAlerta);

/**
 * @route POST /api/alertas/reaprovisionamiento
 * @description Crea una alerta específica de reaprovisionamiento con datos del producto
 * @access Público (requiere datos válidos)
 */
router.post('/reaprovisionamiento', crearReaprovisionamiento);

/**
 * @route PUT /api/alertas/:id/leer
 * @description Marca una alerta específica como leída
 * @param {number} id - ID de la alerta a marcar
 * @access Público (sin autenticación explícita)
 */
router.put('/:id/leer', marcarAlertaLeida);

module.exports = router;