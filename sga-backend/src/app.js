/**
 * Archivo principal de configuración de la aplicación Express
 * Configura middlewares globales y define las rutas de la API
 * @module app
 */

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const productoRoutes = require('./routes/productoRoutes');
const desempenoRoutes = require('./routes/desempenoRoutes');
const extraccionRoutes = require('./routes/extraccionRoutes');
const rutaRoutes = require('./routes/rutaRoutes');
const alertaRoutes = require('./routes/alertaRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes'); 
const laborRoutes = require('./routes/laborRoutes');
const ubicacionRoutes = require('./routes/ubicacionRoutes');

const app = express();

// Middlewares globales
app.use(cors());                          // Habilita CORS para peticiones desde el frontend
app.use(express.json());                  // Parseo de cuerpos JSON
app.use(express.urlencoded({ extended: true })); // Parseo de formularios URL-encoded

// Definición de rutas por módulo
app.use('/api/auth', authRoutes);                // Rutas de autenticación (login, verificar, logout)
app.use('/api/productos', productoRoutes);       // Rutas de productos y stock
app.use('/api/desempeno', desempenoRoutes);      // Rutas de desempeño de operarios
app.use('/api/extracciones', extraccionRoutes);  // Rutas de extracción de productos
app.use('/api/rutas', rutaRoutes);               // Rutas de gestión de rutas de picking
app.use('/api/alertas', alertaRoutes);           // Rutas de alertas del sistema
app.use('/api/usuarios', usuarioRoutes);         // Rutas de gestión de usuarios
app.use('/api/labores', laborRoutes);            // Rutas de labores (pedidos)
app.use('/api/ubicaciones', ubicacionRoutes);    // Rutas de ubicaciones físicas

// Ruta raíz para verificar estado de la API
app.get('/', (req, res) => {
    res.json({ message: 'API SGA funcionando' });
});

module.exports = app;