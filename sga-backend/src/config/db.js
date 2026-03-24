/**
 * Módulo de configuración de base de datos
 * Establece y exporta un pool de conexiones MySQL con soporte de Promesas
 */

const mysql = require('mysql2');

// Creación del pool de conexiones con configuración desde variables de entorno
// El pool permite reutilizar conexiones y manejar múltiples solicitudes concurrentes
const pool = mysql.createPool({
    host: process.env.DB_HOST,           // Host del servidor MySQL
    port: process.env.DB_PORT,           // Puerto de conexión (generalmente 3306)
    user: process.env.DB_USER,           // Usuario de base de datos
    password: process.env.DB_PASSWORD,   // Contraseña del usuario
    database: process.env.DB_NAME,       // Nombre de la base de datos a utilizar
    waitForConnections: true,            // Espera si no hay conexiones disponibles
    connectionLimit: 10,                 // Número máximo de conexiones simultáneas
    queueLimit: 0                        // Límite de cola (0 = ilimitado)
});

// Conversión del pool a versión con Promesas para usar async/await
// Esto evita el uso de callbacks y facilita el manejo de operaciones asíncronas
const promisePool = pool.promise();

// Exportación del pool con soporte de Promesas para uso en otros módulos
module.exports = promisePool;