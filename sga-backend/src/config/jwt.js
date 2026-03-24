/**
 * Módulo de configuración de autenticación JWT (JSON Web Token)
 * Define los parámetros utilizados para la generación y validación de tokens
 */

module.exports = {
    /**
     * Clave secreta utilizada para firmar y verificar los tokens JWT
     * NOTA: En entorno de producción, este valor debe obtenerse desde una variable
     * de entorno (process.env.JWT_SECRET) para mantener la seguridad
     */
    secret: 'sga_almacen_secret_key_2024', // En producción, usar variable de entorno
    
    /**
     * Tiempo de expiración del token
     * Formato: string con unidad de tiempo (h=horas, m=minutos, d=días)
     * Un token expirado requerirá autenticación nuevamente
     */
    expiresIn: '8h' // Token válido por 8 horas
};