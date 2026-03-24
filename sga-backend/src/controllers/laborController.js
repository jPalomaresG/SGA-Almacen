/**
 * Módulo de controlador de labores (pedidos)
 * Gestiona el ciclo de vida de las labores desde creación hasta asignación y completado
 * Implementa descuento de stock FIFO y validaciones de disponibilidad
 */

const db = require('../config/db');

/**
 * Obtiene todas las labores con información agregada de rutas y productos
 * @route GET /api/labores
 * @returns {Array} Labores ordenadas por estado y fecha de creación
 */
const getLabores = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT 
                l.id,
                l.fecha_creacion,
                l.fecha_completado,
                l.estado,
                u.nombre_completo AS creado_por_nombre,
                r.id AS ruta_id,
                r.operario_id,
                op.nombre_completo AS operario_nombre,
                r.estado AS ruta_estado,
                r.porcentaje_completado,
                GROUP_CONCAT(
                    CONCAT(p.nombre, ' (', lp.cantidad_requerida, ')')
                    SEPARATOR ', '
                ) AS productos
             FROM labores l
             LEFT JOIN usuarios u ON l.creado_por = u.id
             LEFT JOIN rutas r ON l.id = r.labor_id
             LEFT JOIN usuarios op ON r.operario_id = op.id
             LEFT JOIN labor_productos lp ON l.id = lp.labor_id
             LEFT JOIN productos p ON lp.producto_id = p.id
             GROUP BY l.id
             ORDER BY 
                CASE 
                    WHEN l.estado = 'pendiente' AND r.id IS NULL THEN 1
                    WHEN l.estado = 'pendiente' AND r.id IS NOT NULL THEN 2
                    ELSE 3
                END,
                l.fecha_creacion DESC`
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener labores:', error);
        res.status(500).json({ error: 'Error al obtener labores' });
    }
};

/**
 * Crea una nueva labor desde el carrito de compras
 * Descuenta automáticamente el stock de las ubicaciones disponibles (FIFO)
 * @route POST /api/labores
 * @body {Array} productos - Lista de productos con {producto_id, cantidad}
 * @body {number} creado_por - ID del usuario que crea la labor
 */
const crearLabor = async (req, res) => {
    try {
        const { productos, creado_por } = req.body;

        if (!productos || productos.length === 0) {
            return res.status(400).json({ 
                error: 'Se requiere al menos un producto' 
            });
        }

        console.log('📦 Recibido pedido:', { productos, creado_por });

        // INICIAR TRANSACCIÓN - Garantiza consistencia entre labor, productos y stock
        await db.query('START TRANSACTION');

        try {
            // Crear la labor
            const [laborResult] = await db.query(
                `INSERT INTO labores (creado_por) VALUES (?)`,
                [creado_por]
            );

            const labor_id = laborResult.insertId;
            console.log(`✅ Labor creada con ID: ${labor_id}`);

            // Procesar cada producto: registrar y descontar stock
            for (const prod of productos) {
                console.log(`🔄 Procesando producto ${prod.producto_id}, cantidad ${prod.cantidad}`);

                // 1. Insertar en labor_productos
                await db.query(
                    `INSERT INTO labor_productos (labor_id, producto_id, cantidad_requerida)
                     VALUES (?, ?, ?)`,
                    [labor_id, prod.producto_id, prod.cantidad]
                );

                // 2. Verificar stock total disponible
                const [stockTotalRows] = await db.query(
                    `SELECT SUM(cantidad) as total 
                     FROM stock 
                     WHERE producto_id = ?`,
                    [prod.producto_id]
                );

                const stockTotal = stockTotalRows[0].total || 0;
                
                if (stockTotal < prod.cantidad) {
                    throw new Error(`Stock insuficiente para producto ID ${prod.producto_id}. Disponible: ${stockTotal}, Requerido: ${prod.cantidad}`);
                }

                // 3. Buscar todas las ubicaciones con stock (ordenadas por cantidad DESC)
                const [ubicacionesStock] = await db.query(
                    `SELECT id, cantidad, ubicacion_id 
                     FROM stock 
                     WHERE producto_id = ? AND cantidad > 0
                     ORDER BY cantidad DESC`,
                    [prod.producto_id]
                );

                if (ubicacionesStock.length === 0) {
                    throw new Error(`No hay stock para producto ID ${prod.producto_id}`);
                }

                // 4. Descontar de las ubicaciones hasta cubrir la cantidad necesaria
                let cantidadPendiente = prod.cantidad;
                
                for (const ubicacion of ubicacionesStock) {
                    if (cantidadPendiente <= 0) break;

                    const cantidadADescontar = Math.min(ubicacion.cantidad, cantidadPendiente);
                    
                    await db.query(
                        `UPDATE stock 
                         SET cantidad = cantidad - ? 
                         WHERE id = ?`,
                        [cantidadADescontar, ubicacion.id]
                    );

                    cantidadPendiente -= cantidadADescontar;
                    console.log(`   ✅ Descontados ${cantidadADescontar} de ubicación ${ubicacion.ubicacion_id}`);
                }

                if (cantidadPendiente > 0) {
                    throw new Error(`Error al descontar stock para producto ID ${prod.producto_id}. Faltan ${cantidadPendiente} unidades`);
                }

                console.log(`   ✅ Stock actualizado correctamente para producto ${prod.producto_id}`);
            }

            // Confirmar transacción
            await db.query('COMMIT');
            console.log('Pedido completado exitosamente');

            res.status(201).json({
                message: 'Labor creada correctamente',
                labor_id: labor_id
            });

        } catch (error) {
            // Revertir cambios en caso de error
            await db.query('ROLLBACK');
            console.error('Error en transacción:', error);
            throw error;
        }

    } catch (error) {
        console.error('Error al crear labor:', error);
        res.status(500).json({ 
            error: 'Error al crear labor',
            detalle: error.message 
        });
    }
};

/**
 * Asigna una labor pendiente a un operario creando una ruta
 * @route POST /api/labores/asignar
 * @body {number} labor_id - ID de la labor a asignar
 * @body {number} operario_id - ID del operario asignado
 * @body {number} supervisor_id - ID del supervisor que realiza la asignación
 */
const asignarLabor = async (req, res) => {
    try {
        const { labor_id, operario_id, supervisor_id } = req.body;

        // Verificar que la labor existe y está pendiente
        const [laborRows] = await db.query(
            'SELECT * FROM labores WHERE id = ? AND estado = "pendiente"',
            [labor_id]
        );

        if (laborRows.length === 0) {
            return res.status(404).json({ 
                error: 'Labor no encontrada o ya completada' 
            });
        }

        // Verificar que el operario existe y tiene rol de operario (rol_id = 3)
        const [operarioRows] = await db.query(
            'SELECT * FROM usuarios WHERE id = ? AND rol_id = 3',
            [operario_id]
        );

        if (operarioRows.length === 0) {
            return res.status(404).json({ 
                error: 'Operario no encontrado' 
            });
        }

        // Obtener productos de la labor
        const [productos] = await db.query(
            `SELECT lp.*, p.nombre 
             FROM labor_productos lp
             JOIN productos p ON lp.producto_id = p.id
             WHERE lp.labor_id = ?`,
            [labor_id]
        );

        // INICIAR TRANSACCIÓN
        await db.query('START TRANSACTION');

        try {
            // Crear la ruta asociada a la labor
            const [rutaResult] = await db.query(
                `INSERT INTO rutas 
                 (labor_id, operario_id, supervisor_id, fecha_asignacion, estado)
                 VALUES (?, ?, ?, CURDATE(), 'pendiente')`,
                [labor_id, operario_id, supervisor_id]
            );

            const ruta_id = rutaResult.insertId;

            // Crear detalles de ruta con los productos de la labor
            for (const prod of productos) {
                // Buscar ubicación con stock para este producto
                const [stockRows] = await db.query(
                    `SELECT ubicacion_id 
                     FROM stock 
                     WHERE producto_id = ? AND cantidad > 0
                     LIMIT 1`,
                    [prod.producto_id]
                );

                const ubicacion_id = stockRows.length > 0 ? stockRows[0].ubicacion_id : 1;

                await db.query(
                    `INSERT INTO ruta_detalle 
                     (ruta_id, producto_id, cantidad_requerida, ubicacion_origen_id)
                     VALUES (?, ?, ?, ?)`,
                    [ruta_id, prod.producto_id, prod.cantidad_requerida, ubicacion_id]
                );
            }

            await db.query('COMMIT');

            res.json({
                message: 'Labor asignada correctamente',
                ruta_id: ruta_id
            });

        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }

    } catch (error) {
        console.error('Error al asignar labor:', error);
        res.status(500).json({ error: 'Error al asignar labor' });
    }
};

/**
 * Marca una labor como completada
 * @route PUT /api/labores/:labor_id/completar
 * @param {number} labor_id - ID de la labor a completar
 */
const completarLabor = async (req, res) => {
    try {
        const { labor_id } = req.params;

        await db.query(
            `UPDATE labores 
             SET estado = 'completada', fecha_completado = NOW()
             WHERE id = ?`,
            [labor_id]
        );

        res.json({ message: 'Labor completada correctamente' });

    } catch (error) {
        console.error('Error al completar labor:', error);
        res.status(500).json({ error: 'Error al completar labor' });
    }
};

module.exports = {
    getLabores,
    crearLabor,
    asignarLabor,
    completarLabor
};