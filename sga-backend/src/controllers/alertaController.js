/**
 * Módulo de controlador de alertas
 * Gestiona la creación, consulta y actualización de alertas del sistema
 * Maneja alertas de stock, reaprovisionamiento, incidencias y mensajes
 */

const db = require('../config/db');

/**
 * Obtiene todas las alertas pendientes (no leídas)
 * @route GET /api/alertas/pendientes
 * @param {number} usuario_id - Opcional: Filtra alertas por destinatario específico
 * @returns {Array} Lista de alertas con información de origen, destino, producto y estado
 */
const getAlertasPendientes = async (req, res) => {
    try {
        const { usuario_id } = req.query; // Opcional: filtrar por destinatario
        
        let query = `
            SELECT 
                a.id,
                a.tipo,
                a.titulo,
                a.descripcion,
                a.leida,
                a.created_at,
                u_origen.nombre_completo AS usuario_origen,
                u_destino.nombre_completo AS usuario_destino,
                p.nombre AS producto,
                p.codigo_qr
            FROM alertas a
            LEFT JOIN usuarios u_origen ON a.usuario_origen_id = u_origen.id
            LEFT JOIN usuarios u_destino ON a.usuario_destino_id = u_destino.id
            LEFT JOIN productos p ON a.producto_id = p.id
            WHERE a.leida = FALSE
        `;
        
        const params = [];
        
        // Filtro opcional por usuario destinatario (incluye alertas sin destinatario específico)
        if (usuario_id) {
            query += ` AND (a.usuario_destino_id = ? OR a.usuario_destino_id IS NULL)`;
            params.push(usuario_id);
        }
        
        query += ` ORDER BY a.created_at DESC`; // Orden descendente: las más recientes primero
        
        const [rows] = await db.query(query, params);
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener alertas:', error);
        res.status(500).json({ error: 'Error al obtener alertas' });
    }
};

/**
 * Crea una nueva alerta genérica en el sistema
 * @route POST /api/alertas
 * @body {string} tipo - Tipo de alerta (reaprovisionamiento, mensaje, alerta_stock, incidencia)
 * @body {string} titulo - Título descriptivo de la alerta
 * @body {string} descripcion - Detalle de la alerta
 * @body {number} usuario_origen_id - ID del usuario que genera la alerta
 * @body {number} usuario_destino_id - ID del usuario destinatario (opcional)
 * @body {number} producto_id - ID del producto relacionado (opcional)
 */
const crearAlerta = async (req, res) => {
    try {
        const { 
            tipo, 
            titulo, 
            descripcion, 
            usuario_origen_id, 
            usuario_destino_id, 
            producto_id 
        } = req.body;

        // Validaciones básicas de campos obligatorios
        if (!tipo || !titulo) {
            return res.status(400).json({ 
                error: 'tipo y titulo son requeridos' 
            });
        }

        // Validación de tipo de alerta contra lista blanca
        const tiposPermitidos = ['reaprovisionamiento', 'mensaje', 'alerta_stock', 'incidencia'];
        if (!tiposPermitidos.includes(tipo)) {
            return res.status(400).json({ 
                error: 'Tipo de alerta no válido',
                tipos_permitidos: tiposPermitidos
            });
        }

        const [result] = await db.query(
            `INSERT INTO alertas 
             (tipo, titulo, descripcion, usuario_origen_id, usuario_destino_id, producto_id)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [tipo, titulo, descripcion, usuario_origen_id, usuario_destino_id, producto_id]
        );

        res.status(201).json({
            message: 'Alerta creada correctamente',
            alerta_id: result.insertId
        });

    } catch (error) {
        console.error('Error al crear alerta:', error);
        res.status(500).json({ error: 'Error al crear la alerta' });
    }
};

/**
 * Marca una alerta como leída registrando la fecha de lectura
 * @route PUT /api/alertas/:id/leida
 * @param {number} id - ID de la alerta a marcar como leída
 */
const marcarAlertaLeida = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            `UPDATE alertas 
             SET leida = TRUE, fecha_lectura = NOW() 
             WHERE id = ?`,
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Alerta no encontrada' });
        }

        res.json({
            message: 'Alerta marcada como leída',
            alerta_id: id
        });

    } catch (error) {
        console.error('Error al marcar alerta:', error);
        res.status(500).json({ error: 'Error al actualizar la alerta' });
    }
};

/**
 * Crea una alerta específica de reaprovisionamiento
 * Calcula automáticamente el título y descripción basado en el producto y stock actual
 * @route POST /api/alertas/reaprovisionamiento
 * @body {number} producto_id - ID del producto que necesita reaprovisionamiento
 * @body {number} cantidad_necesaria - Cantidad solicitada para reabastecer
 * @body {number} usuario_origen_id - ID del usuario que solicita el reaprovisionamiento
 */
const crearReaprovisionamiento = async (req, res) => {
    try {
        const { producto_id, cantidad_necesaria, usuario_origen_id } = req.body;

        if (!producto_id || !cantidad_necesaria) {
            return res.status(400).json({ 
                error: 'producto_id y cantidad_necesaria son requeridos' 
            });
        }

        // Obtener información actual del producto y su stock
        const [productoRows] = await db.query(
            `SELECT p.nombre, s.cantidad, s.stock_minimo
             FROM productos p
             JOIN stock s ON p.id = s.producto_id
             WHERE p.id = ?`,
            [producto_id]
        );

        if (productoRows.length === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }

        const producto = productoRows[0];
        
        // Construcción dinámica del mensaje con datos del producto
        const titulo = `Reaprovisionamiento necesario: ${producto.nombre}`;
        const descripcion = `Stock actual: ${producto.cantidad} unidades. ` +
                           `Mínimo requerido: ${producto.stock_minimo}. ` +
                           `Cantidad solicitada: ${cantidad_necesaria}`;

        // Subconsulta para asignar automáticamente al primer supervisor disponible (rol_id = 2)
        const [result] = await db.query(
            `INSERT INTO alertas 
             (tipo, titulo, descripcion, usuario_origen_id, producto_id, usuario_destino_id)
             VALUES ('reaprovisionamiento', ?, ?, ?, ?, 
                     (SELECT id FROM usuarios WHERE rol_id = 2 LIMIT 1))`, // Envía al primer supervisor
            [titulo, descripcion, usuario_origen_id, producto_id]
        );

        res.status(201).json({
            message: 'Solicitud de reaprovisionamiento enviada',
            alerta_id: result.insertId
        });

    } catch (error) {
        console.error('Error al crear reaprovisionamiento:', error);
        res.status(500).json({ error: 'Error al crear solicitud de reaprovisionamiento' });
    }
};

/**
 * Obtiene estadísticas agregadas de alertas agrupadas por tipo
 * @route GET /api/alertas/estadisticas
 * @returns {Array} Totales, pendientes y leídas por cada tipo de alerta, más un total general
 */
const getEstadisticasAlertas = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT 
                tipo,
                COUNT(*) as total,
                SUM(CASE WHEN leida = FALSE THEN 1 ELSE 0 END) as pendientes,
                SUM(CASE WHEN leida = TRUE THEN 1 ELSE 0 END) as leidas
             FROM alertas
             GROUP BY tipo
             UNION ALL
             SELECT 
                'TOTAL' as tipo,
                COUNT(*) as total,
                SUM(CASE WHEN leida = FALSE THEN 1 ELSE 0 END) as pendientes,
                SUM(CASE WHEN leida = TRUE THEN 1 ELSE 0 END) as leidas
             FROM alertas`
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
};

module.exports = {
    getAlertasPendientes,
    crearAlerta,
    marcarAlertaLeida,
    crearReaprovisionamiento,
    getEstadisticasAlertas
};