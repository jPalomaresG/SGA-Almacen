/**
 * Módulo de controlador de pedidos públicos
 * Permite la creación de pedidos desde clientes externos sin autenticación
 * Los pedidos se registran como labores pendientes para procesamiento interno
 */

const db = require('../config/db');

/**
 * Crea un pedido desde el público (sin autenticación)
 * @route POST /api/pedidos/publico
 * @body {Object} cliente - Datos del cliente {nombre, email, telefono?}
 * @body {Array} productos - Lista de productos con {producto_id, cantidad}
 * @returns {Object} ID del pedido creado (labor_id)
 */
const crearPedidoPublico = async (req, res) => {
    try {
        const { cliente, productos } = req.body;

        // Validación de datos del cliente
        if (!cliente.nombre || !cliente.email) {
            return res.status(400).json({ 
                error: 'Nombre y email son requeridos' 
            });
        }

        if (!productos || productos.length === 0) {
            return res.status(400).json({ 
                error: 'Se requiere al menos un producto' 
            });
        }

        await db.query('START TRANSACTION');

        try {
            // Crear la labor (pedido) sin usuario asociado (creado_por = NULL)
            const [laborResult] = await db.query(
                `INSERT INTO labores (creado_por, estado) 
                 VALUES (NULL, 'pendiente')`,
                []
            );

            const labor_id = laborResult.insertId;

            // Guardar info del cliente (pendiente: crear tabla clientes)
            // Por ahora lo guardamos en la descripción o notas

            // Insertar productos en la labor
            for (const prod of productos) {
                await db.query(
                    `INSERT INTO labor_productos (labor_id, producto_id, cantidad_requerida)
                     VALUES (?, ?, ?)`,
                    [labor_id, prod.producto_id, prod.cantidad]
                );
            }

            await db.query('COMMIT');

            res.status(201).json({
                message: 'Pedido realizado correctamente',
                pedido_id: labor_id
            });

        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }

    } catch (error) {
        console.error('Error creando pedido:', error);
        res.status(500).json({ error: 'Error al crear el pedido' });
    }
};

module.exports = {
    crearPedidoPublico
};