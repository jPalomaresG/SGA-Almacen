/**
 * Módulo de rutas de autenticación
 * Define los endpoints para login, verificación de token y logout
 * @module routes/authRoutes
 */

const express = require('express');
const router = express.Router();
const { login, verificarToken, logout } = require('../controllers/authController');
const { verificarToken: authMiddleware } = require('../middleware/auth');

// ==================== RUTAS DE AUTENTICACIÓN ====================

/**
 * @route POST /api/auth/login
 * @description Inicia sesión con username y password, retorna token JWT
 * @access Público (sin autenticación previa)
 * @body {string} username - Nombre de usuario
 * @body {string} password - Contraseña en texto plano
 */
router.post('/login', login);

/**
 * @route GET /api/auth/verificar
 * @description Verifica la validez de un token JWT
 * @access Protegido (requiere token válido)
 * @header Authorization: Bearer <token>
 */
router.get('/verificar', authMiddleware, verificarToken);

/**
 * @route POST /api/auth/logout
 * @description Cierra la sesión del usuario (stateless - solo informa al cliente)
 * @access Protegido (requiere token válido)
 * @header Authorization: Bearer <token>
 */
router.post('/logout', authMiddleware, logout);

module.exports = router;