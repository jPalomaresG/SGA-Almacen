/**
 * Módulo de rutas de desempeño
 * Define los endpoints para consultas de productividad de operarios
 * @module routes/desempenoRoutes
 */

const express = require('express');
const router = express.Router();
const { getDesempenoDiario, getResumenDesempeno } = require('../controllers/desempenoController');

// ==================== RUTAS DE DESEMPEÑO ====================

/**
 * @route GET /api/desempeno/diario
 * @description Obtiene tabla completa de desempeño por hora y operario
 * @query {string} fecha - Fecha en formato YYYY-MM-DD (opcional, por defecto fecha actual)
 * @returns {Object} Datos formateados en tabla pivote con totales
 * @access Público (sin autenticación explícita)
 */
router.get('/diario', getDesempenoDiario);

/**
 * @route GET /api/desempeno/resumen
 * @description Obtiene resumen de totales por operario
 * @query {string} fecha - Fecha en formato YYYY-MM-DD (opcional, por defecto fecha actual)
 * @returns {Object} Resumen con total de extracciones y horas trabajadas por operario
 * @access Público (sin autenticación explícita)
 */
router.get('/resumen', getResumenDesempeno);

module.exports = router;