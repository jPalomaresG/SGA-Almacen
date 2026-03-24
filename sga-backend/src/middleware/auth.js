/**
 * Módulo de middleware de autenticación y autorización
 * Proporciona capas de seguridad para proteger endpoints basados en:
 * - Validación de tokens JWT
 * - Control de acceso por roles
 * - Verificación de propiedad de recursos
 * 
 * @module middleware/auth
 */

const jwt = require('jsonwebtoken');
const { secret } = require('../config/jwt');
const db = require('../config/db');

/**
 * Middleware de verificación de token JWT
 * Extrae el token del header Authorization, lo valida y adjunta los datos del usuario a la request
 * 
 * @param {Object} req - Objeto de solicitud Express
 * @param {Object} res - Objeto de respuesta Express
 * @param {Function} next - Función next de Express
 * 
 * @example
 * // Header esperado: Authorization: Bearer <token>
 */
const verificarToken = (req, res, next) => {
    try {
        // Extraer token del header Authorization (formato: "Bearer <token>")
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ 
                error: 'No autorizado - Token no proporcionado' 
            });
        }

        // Verificar y decodificar el token usando la clave secreta
        const decoded = jwt.verify(token, secret);
        
        // Adjuntar datos del usuario decodificado a la request para uso posterior
        req.usuario = decoded;
        
        next();
    } catch (error) {
        console.error('Error verificando token:', error);
        
        // Manejo específico para token expirado (mejor experiencia de usuario)
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: 'Sesión expirada' 
            });
        }
        
        // Token inválido por otras razones (firma incorrecta, malformado, etc.)
        return res.status(401).json({ 
            error: 'Token inválido' 
        });
    }
};

/**
 * Middleware de verificación de roles
 * Factory que retorna un middleware que valida si el usuario tiene uno de los roles permitidos
 * 
 * @param {string[]} rolesPermitidos - Array de nombres de roles autorizados (ej: ['root', 'supervisor'])
 * @returns {Function} Middleware de Express que valida roles
 * 
 * @example
 * // Uso en ruta:
 * router.get('/admin', verificarToken, verificarRol(['root']), adminController.getDashboard);
 */
const verificarRol = (rolesPermitidos) => {
    return (req, res, next) => {
        // Verificar que el usuario esté autenticado (token previamente validado)
        if (!req.usuario) {
            return res.status(401).json({ 
                error: 'No autorizado' 
            });
        }

        // Validar si el rol del usuario está en la lista de permitidos
        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({ 
                error: 'No tienes permisos para realizar esta acción',
                roles_requeridos: rolesPermitidos,
                rol_actual: req.usuario.rol
            });
        }

        next();
    };
};

/**
 * Middleware de verificación de propiedad de recurso
 * Factory que valida si el usuario tiene permisos para acceder/modificar un recurso específico
 * Reglas de negocio:
 * - Root: acceso total a cualquier recurso
 * - Supervisor: puede acceder a recursos de operarios (rol_id = 3)
 * - Operario/Usuario normal: solo puede acceder a sus propios recursos
 * 
 * @param {string} parametroId - Nombre del parámetro en req.params que contiene el ID del recurso (por defecto 'id')
 * @returns {Function} Middleware asíncrono de Express que valida propiedad
 * 
 * @example
 * // Uso en ruta:
 * router.put('/usuarios/:id', verificarToken, verificarPropietario('id'), usuarioController.actualizarUsuario);
 */
const verificarPropietario = (parametroId = 'id') => {
    return async (req, res, next) => {
        try {
            const usuarioId = req.params[parametroId];
            
            // ROOT: Tiene acceso total a cualquier recurso sin restricciones
            if (req.usuario.rol === 'root') {
                return next();
            }

            // SUPERVISOR: Puede acceder/modificar recursos de operarios (rol_id = 3)
            if (req.usuario.rol === 'supervisor') {
                const [rows] = await db.query(
                    'SELECT rol_id FROM usuarios WHERE id = ?',
                    [usuarioId]
                );
                
                // Verificar que el recurso pertenece a un operario
                if (rows.length > 0 && rows[0].rol_id === 3) {
                    return next();
                }
            }

            // OPERARIO / USUARIO NORMAL: Solo puede acceder a sus propios recursos
            // Comparación numérica para evitar problemas de tipo (string vs number)
            if (parseInt(usuarioId) === req.usuario.id) {
                return next();
            }

            // Si ninguna condición se cumple, denegar acceso
            return res.status(403).json({ 
                error: 'No tienes permiso para modificar este usuario' 
            });

        } catch (error) {
            console.error('Error verificando propietario:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    };
};

module.exports = {
    verificarToken,
    verificarRol,
    verificarPropietario
};