/**
 * Punto de entrada principal del servidor
 * Carga variables de entorno, inicializa la aplicación Express y levanta el servidor
 * @module server
 */

require('dotenv').config();   // Carga variables de entorno desde archivo .env
const app = require('./src/app');

const PORT = process.env.PORT || 3000;   // Puerto configurable por variable de entorno o por defecto 3000

// Inicia el servidor en el puerto especificado
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`Login endpoint: http://localhost:${PORT}/api/auth/login`);
});