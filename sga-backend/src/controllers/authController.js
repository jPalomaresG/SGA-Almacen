/**
 * Módulo de controlador de autenticación
 * Gestiona el login, verificación de tokens y logout
 * Implementa autenticación stateless con JWT
 */

const db = require('../config/db');
const jwt = require('jsonwebtoken');
const { secret, expiresIn } = require('../config/jwt');

/**
 * Realiza el inicio de sesión de un usuario
 * @route POST /api/auth/login
 * @body {string} username - Nombre de usuario
 * @body {string} password - Contraseña en texto plano
 * @returns {Object} Token JWT y datos básicos del usuario autenticado
 */
const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validación de campos obligatorios
        if (!username || !password) {
            return res.status(400).json({ 
                error: 'Usuario y contraseña son requeridos' 
            });
        }

        // Consulta que obtiene usuario con su rol, solo si está activo
        const [rows] = await db.query(
            `SELECT u.id, u.username, u.password_hash, u.nombre_completo, 
                    r.nombre AS rol, u.activo
             FROM usuarios u
             JOIN roles r ON u.rol_id = r.id
             WHERE u.username = ? AND u.activo = 1`,
            [username]
        );

        if (rows.length === 0) {
            return res.status(401).json({ 
                error: 'Usuario o contraseña incorrectos' 
            });
        }

        const usuario = rows[0];

        // Verificación de contraseña (texto plano - pendiente migración a bcrypt)
        if (usuario.password_hash !== password) {
            return res.status(401).json({ 
                error: 'Usuario o contraseña incorrectos' 
            });
        }

        // Generación de token JWT con datos esenciales del usuario
        const token = jwt.sign(
            { 
                id: usuario.id, 
                username: usuario.username, 
                rol: usuario.rol,
                nombre: usuario.nombre_completo
            },
            secret,
            { expiresIn }
        );

        // Registro de último acceso para auditoría
        await db.query(
            'UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?',
            [usuario.id]
        );

        res.json({
            message: 'Login exitoso',
            token,
            usuario: {
                id: usuario.id,
                username: usuario.username,
                nombre: usuario.nombre_completo,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ 
            error: 'Error interno del servidor' 
        });
    }
};

/**
 * Verifica la validez de un token JWT
 * @route GET /api/auth/verificar
 * @returns {Object} Estado de validez y datos del usuario extraídos del token
 * @note El token ya es verificado por el middleware, este endpoint solo retorna la información
 */
const verificarToken = async (req, res) => {
    try {
        // El token ya fue verificado por el middleware
        // Solo devolvemos los datos del usuario
        res.json({
            valido: true,
            usuario: req.usuario
        });
    } catch (error) {
        console.error('Error verificando token:', error);
        res.status(500).json({ 
            error: 'Error interno del servidor' 
        });
    }
};

/**
 * Cierra la sesión del usuario
 * @route POST /api/auth/logout
 * @note JWT es stateless, por lo que solo se informa al cliente que debe descartar el token
 */
const logout = async (req, res) => {
    // JWT es stateless, solo informamos al cliente
    res.json({ 
        message: 'Sesión cerrada correctamente' 
    });
};

module.exports = { 
    login, 
    verificarToken, 
    logout 
};