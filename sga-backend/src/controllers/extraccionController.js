/**
 * Módulo de controlador de extracciones
 * Gestiona el registro de extracciones de productos por parte de operarios
 * Implementa validaciones de stock, control de rutas y actualización de métricas de desempeño
 */

const db = require('../config/db');

/**
 * Registra una extracción de producto en una ruta activa
 * @route POST /api/extracciones
 * @body {number} ruta_detalle_id - ID del detalle de ruta donde se extrae el producto
 * @body {number} cantidad_extraida - Cantidad de unidades extraídas
 * @body {number} usuario_id - ID del operario que realiza la extracción
 * @returns {Object} Datos actualizados de la ruta y detalle tras la extracción
 */
const registrarExtraccion = async (req, res) => {
    try {
        const { ruta_detalle_id, cantidad_extraida, usuario_id } = req.body;

        // Validación de campos requeridos
        if (!ruta_detalle_id || !cantidad_extraida || !usuario_id) {
            return res.status(400).json({ 
                error: 'ruta_detalle_id, cantidad_extraida y usuario_id son requeridos' 
            });
        }

        if (cantidad_extraida <= 0) {
            return res.status(400).json({ 
                error: 'La cantidad debe ser mayor a 0' 
            });
        }

        // Verificar que el detalle de ruta existe y obtener información de contexto
        const [detalleRows] = await db.query(
            `SELECT rd.*, r.operario_id, r.estado AS ruta_estado
             FROM ruta_detalle rd
             JOIN rutas r ON rd.ruta_id = r.id
             WHERE rd.id = ?`,
            [ruta_detalle_id]
        );

        if (detalleRows.length === 0) {
            return res.status(404).json({ 
                error: 'Detalle de ruta no encontrado' 
            });
        }

        const detalle = detalleRows[0];

        // Validación de autorización: solo el operario asignado puede extraer
        if (detalle.operario_id !== usuario_id) {
            return res.status(403).json({ 
                error: 'No tienes permiso para registrar extracciones en esta ruta' 
            });
        }

        // Validación de estado de ruta: solo rutas en curso permiten extracciones
        if (detalle.ruta_estado !== 'en_curso') {
            return res.status(400).json({ 
                error: 'La ruta no está en curso' 
            });
        }

        // Validación de límite: no exceder la cantidad requerida
        const nuevaCantidadExtraida = detalle.cantidad_extraida + cantidad_extraida;
        if (nuevaCantidadExtraida > detalle.cantidad_requerida) {
            return res.status(400).json({ 
                error: 'La cantidad extraída no puede superar la cantidad requerida',
                cantidad_requerida: detalle.cantidad_requerida,
                cantidad_extraida_actual: detalle.cantidad_extraida,
                cantidad_maxima_permitida: detalle.cantidad_requerida - detalle.cantidad_extraida
            });
        }

        // Validación de stock disponible en ubicación origen
        const [stockRows] = await db.query(
            `SELECT cantidad FROM stock 
             WHERE producto_id = ? AND ubicacion_id = ?`,
            [detalle.producto_id, detalle.ubicacion_origen_id]
        );

        if (stockRows.length === 0 || stockRows[0].cantidad < cantidad_extraida) {
            return res.status(400).json({ 
                error: 'Stock insuficiente',
                stock_disponible: stockRows[0]?.cantidad || 0
            });
        }

        // INICIAR TRANSACCIÓN - Operaciones atómicas para garantizar consistencia
        await db.query('START TRANSACTION');

        try {
            // 1. Actualizar el detalle de la ruta con la nueva cantidad extraída
            await db.query(
                `UPDATE ruta_detalle 
                 SET cantidad_extraida = cantidad_extraida + ?,
                     estado = CASE 
                         WHEN cantidad_extraida + ? >= cantidad_requerida THEN 'completada'
                         ELSE 'parcial'
                     END,
                     hora_extraccion = NOW()
                 WHERE id = ?`,
                [cantidad_extraida, cantidad_extraida, ruta_detalle_id]
            );

            // 2. Descontar del stock físico en la ubicación origen
            await db.query(
                `UPDATE stock 
                 SET cantidad = cantidad - ?
                 WHERE producto_id = ? AND ubicacion_id = ?`,
                [cantidad_extraida, detalle.producto_id, detalle.ubicacion_origen_id]
            );

            // 3. Registrar en desempeño diario del operario (con upsert por hora)
            const hora = new Date().getHours();
            const horaFormato = hora.toString().padStart(2, '0') + ':00:00';
            
            await db.query(
                `INSERT INTO desempeno_diario (usuario_id, fecha, hora, extracciones_realizadas)
                 VALUES (?, CURDATE(), ?, ?)
                 ON DUPLICATE KEY UPDATE
                 extracciones_realizadas = extracciones_realizadas + ?`,
                [usuario_id, horaFormato, cantidad_extraida, cantidad_extraida]
            );

            // 4. Verificar si la ruta está completamente completada
            const [pendientesRows] = await db.query(
                `SELECT COUNT(*) as pendientes
                 FROM ruta_detalle
                 WHERE ruta_id = ? AND estado != 'completada'`,
                [detalle.ruta_id]
            );

            if (pendientesRows[0].pendientes === 0) {
                // Todos los productos de la ruta están completados
                await db.query(
                    `UPDATE rutas 
                     SET estado = 'completada', 
                         porcentaje_completado = 100,
                         hora_fin = NOW()
                     WHERE id = ?`,
                    [detalle.ruta_id]
                );
            } else {
                // Actualizar porcentaje de progreso de la ruta
                const [totalRows] = await db.query(
                    `SELECT 
                        COUNT(*) as total,
                        SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as completadas
                     FROM ruta_detalle
                     WHERE ruta_id = ?`,
                    [detalle.ruta_id]
                );
                
                const porcentaje = (totalRows[0].completadas / totalRows[0].total) * 100;
                
                await db.query(
                    `UPDATE rutas 
                     SET porcentaje_completado = ?
                     WHERE id = ?`,
                    [porcentaje, detalle.ruta_id]
                );
            }

            // 5. Verificar si el stock ha caído por debajo del mínimo y generar alerta
            const [stockActualRows] = await db.query(
                `SELECT s.cantidad, s.stock_minimo, p.nombre
                 FROM stock s
                 JOIN productos p ON s.producto_id = p.id
                 WHERE s.producto_id = ? AND s.ubicacion_id = ?`,
                [detalle.producto_id, detalle.ubicacion_origen_id]
            );

            if (stockActualRows[0].cantidad <= stockActualRows[0].stock_minimo) {
                await db.query(
                    `INSERT INTO alertas (tipo, titulo, descripcion, producto_id)
                     VALUES ('alerta_stock', 'Stock bajo', ?, ?)`,
                    [`El producto ${stockActualRows[0].nombre} tiene stock bajo (${stockActualRows[0].cantidad} unidades)`, 
                     detalle.producto_id]
                );
            }

            // CONFIRMAR TRANSACCIÓN - Persistir todos los cambios
            await db.query('COMMIT');

            // Obtener datos actualizados para la respuesta
            const [rutaActualizada] = await db.query(
                `SELECT r.id, r.labor_id, r.estado, r.porcentaje_completado,
                        rd.id as detalle_id, rd.cantidad_extraida, rd.estado as detalle_estado,
                        p.nombre as producto, p.codigo_qr
                 FROM rutas r
                 JOIN ruta_detalle rd ON r.id = rd.ruta_id
                 JOIN productos p ON rd.producto_id = p.id
                 WHERE r.id = ?`,
                [detalle.ruta_id]
            );

            res.json({
                message: 'Extracción registrada correctamente',
                data: {
                    ruta_id: detalle.ruta_id,
                    ruta_estado: rutaActualizada[0]?.estado,
                    porcentaje_completado: rutaActualizada[0]?.porcentaje_completado,
                    detalle_actualizado: {
                        id: ruta_detalle_id,
                        cantidad_extraida: nuevaCantidadExtraida,
                        estado: nuevaCantidadExtraida >= detalle.cantidad_requerida ? 'completada' : 'parcial'
                    }
                }
            });

        } catch (error) {
            // SI HAY ERROR, REVERTIR TRANSACCIÓN
            await db.query('ROLLBACK');
            throw error;
        }

    } catch (error) {
        console.error('Error al registrar extracción:', error);
        res.status(500).json({ 
            error: 'Error al registrar la extracción',
            detalle: error.message 
        });
    }
};

/**
 * Obtiene los detalles pendientes de una ruta específica
 * @route GET /api/extracciones/pendientes/:ruta_id
 * @param {number} ruta_id - ID de la ruta a consultar
 * @returns {Array} Lista de productos pendientes con cantidades requeridas y extraídas
 */
const getPendientesByRuta = async (req, res) => {
    try {
        const { ruta_id } = req.params;
        
        const [rows] = await db.query(
            `SELECT rd.id, rd.cantidad_requerida, rd.cantidad_extraida,
                    p.id as producto_id, p.nombre as producto, p.codigo_qr,
                    u.codigo as ubicacion
             FROM ruta_detalle rd
             JOIN productos p ON rd.producto_id = p.id
             JOIN ubicaciones u ON rd.ubicacion_origen_id = u.id
             WHERE rd.ruta_id = ? AND rd.estado != 'completada'`,
            [ruta_id]
        );
        
        res.json(rows);
        
    } catch (error) {
        console.error('Error al obtener pendientes:', error);
        res.status(500).json({ error: 'Error al obtener productos pendientes' });
    }
};

module.exports = {
    registrarExtraccion,
    getPendientesByRuta
};