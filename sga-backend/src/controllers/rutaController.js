/**
 * Módulo de controlador de rutas
 * Gestiona las rutas de picking asignadas a operarios
 * Controla ciclo de vida de rutas, seguimiento de progreso y métricas de tiempo
 */

const db = require('../config/db');

/**
 * Obtiene todas las rutas activas (pendientes o en curso) para supervisores
 * @route GET /api/rutas/activas
 * @returns {Array} Rutas con información agregada de productos, progreso y tiempos
 */
const getRutasActivas = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT 
                r.id,
                r.labor_id,
                u_operario.nombre_completo AS operario,
                u_supervisor.nombre_completo AS supervisor,
                r.fecha_asignacion,
                r.estado,
                r.porcentaje_completado,
                r.tiempo_estimado,
                CASE 
                    WHEN r.estado = 'en_curso' AND r.hora_inicio IS NOT NULL 
                    THEN TIMESTAMPDIFF(MINUTE, r.hora_inicio, NOW())
                    ELSE NULL
                END AS tiempo_transcurrido,
                COUNT(rd.id) AS total_productos,
                SUM(rd.cantidad_requerida) AS unidades_totales,
                SUM(rd.cantidad_extraida) AS unidades_extraidas
             FROM rutas r
             JOIN usuarios u_operario ON r.operario_id = u_operario.id
             LEFT JOIN usuarios u_supervisor ON r.supervisor_id = u_supervisor.id
             LEFT JOIN ruta_detalle rd ON r.id = rd.ruta_id
             WHERE r.estado IN ('pendiente', 'en_curso')
             GROUP BY r.id
             ORDER BY 
                CASE r.estado
                    WHEN 'en_curso' THEN 1
                    WHEN 'pendiente' THEN 2
                    ELSE 3
                END,
                r.fecha_asignacion DESC`
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener rutas activas:', error);
        res.status(500).json({ error: 'Error al obtener rutas activas' });
    }
};

/**
 * Obtiene todas las rutas asignadas a un operario específico
 * @route GET /api/rutas/operario/:operario_id
 * @param {number} operario_id - ID del operario
 * @returns {Array} Rutas del operario con métricas de progreso real
 */
const getRutasByOperario = async (req, res) => {
    try {
        const { operario_id } = req.params;
        
        const [rows] = await db.query(
            `SELECT 
                r.id,
                r.labor_id,
                r.fecha_asignacion,
                r.estado,
                r.porcentaje_completado,
                r.tiempo_estimado,
                CASE 
                    WHEN r.estado = 'en_curso' AND r.hora_inicio IS NOT NULL 
                    THEN TIMESTAMPDIFF(MINUTE, r.hora_inicio, NOW())
                    ELSE NULL
                END AS tiempo_transcurrido,
                COUNT(rd.id) AS total_productos,
                SUM(rd.cantidad_requerida) AS unidades_totales,
                SUM(rd.cantidad_extraida) AS unidades_extraidas,
                CASE 
                    WHEN SUM(rd.cantidad_requerida) > 0 
                    THEN (SUM(rd.cantidad_extraida) / SUM(rd.cantidad_requerida)) * 100
                    ELSE 0
                END AS progreso_real
             FROM rutas r
             LEFT JOIN ruta_detalle rd ON r.id = rd.ruta_id
             WHERE r.operario_id = ?
             GROUP BY r.id
             ORDER BY 
                CASE r.estado
                    WHEN 'en_curso' THEN 1
                    WHEN 'pendiente' THEN 2
                    WHEN 'completada' THEN 3
                    ELSE 4
                END,
                r.fecha_asignacion DESC`,
            [operario_id]
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener rutas del operario:', error);
        res.status(500).json({ error: 'Error al obtener rutas del operario' });
    }
};

/**
 * Obtiene información detallada de una ruta específica incluyendo sus productos
 * @route GET /api/rutas/:ruta_id/detalle
 * @param {number} ruta_id - ID de la ruta
 * @returns {Object} Información de la ruta y lista de productos con sus estados
 */
const getRutaDetalle = async (req, res) => {
    try {
        const { ruta_id } = req.params;
        
        // Información general de la ruta
        const [rutaInfo] = await db.query(
            `SELECT 
                r.*,
                u_operario.nombre_completo AS operario,
                u_operario.username AS operario_username,
                u_supervisor.nombre_completo AS supervisor
             FROM rutas r
             JOIN usuarios u_operario ON r.operario_id = u_operario.id
             LEFT JOIN usuarios u_supervisor ON r.supervisor_id = u_supervisor.id
             WHERE r.id = ?`,
            [ruta_id]
        );
        
        if (rutaInfo.length === 0) {
            return res.status(404).json({ error: 'Ruta no encontrada' });
        }
        
        // Detalle de productos de la ruta con información de extracciones
        const [detalle] = await db.query(
            `SELECT 
                rd.id,
                rd.cantidad_requerida,
                rd.cantidad_extraida,
                rd.estado,
                rd.hora_extraccion,
                p.id AS producto_id,
                p.nombre AS producto,
                p.codigo_qr,
                u.codigo AS ubicacion
             FROM ruta_detalle rd
             JOIN productos p ON rd.producto_id = p.id
             JOIN ubicaciones u ON rd.ubicacion_origen_id = u.id
             WHERE rd.ruta_id = ?
             ORDER BY p.nombre`,
            [ruta_id]
        );
        
        res.json({
            ruta: rutaInfo[0],
            productos: detalle
        });
    } catch (error) {
        console.error('Error al obtener detalle de ruta:', error);
        res.status(500).json({ error: 'Error al obtener detalle de ruta' });
    }
};

/**
 * Crea una nueva ruta (solo supervisores)
 * @route POST /api/rutas
 * @body {number} labor_id - ID de la labor asociada
 * @body {number} operario_id - ID del operario asignado
 * @body {number} supervisor_id - ID del supervisor que crea la ruta
 * @body {Array} productos - Lista de productos con {producto_id, cantidad_requerida, ubicacion_id}
 * @body {number} tiempo_estimado - Tiempo estimado en minutos (opcional)
 * @body {string} prioridad - Prioridad de la ruta (normal/alta) - por defecto 'normal'
 */
const crearRuta = async (req, res) => {
    try {
        const { 
            labor_id, 
            operario_id, 
            supervisor_id, 
            productos, // Array de { producto_id, cantidad_requerida, ubicacion_id }
            tiempo_estimado,
            prioridad = 'normal'
        } = req.body;

        // Validaciones básicas
        if (!labor_id || !operario_id || !productos || productos.length === 0) {
            return res.status(400).json({ 
                error: 'labor_id, operario_id y al menos un producto son requeridos' 
            });
        }

        // Verificar que el operario existe y tiene rol de operario (rol_id = 3)
        const [operarioRows] = await db.query(
            'SELECT id, rol_id FROM usuarios WHERE id = ? AND activo = 1',
            [operario_id]
        );

        if (operarioRows.length === 0) {
            return res.status(404).json({ error: 'Operario no encontrado' });
        }

        if (operarioRows[0].rol_id !== 3) {
            return res.status(400).json({ error: 'El usuario seleccionado no es un operario' });
        }

        // INICIAR TRANSACCIÓN
        await db.query('START TRANSACTION');

        try {
            // Crear la ruta
            const [rutaResult] = await db.query(
                `INSERT INTO rutas 
                 (labor_id, operario_id, supervisor_id, fecha_asignacion, tiempo_estimado, prioridad, estado)
                 VALUES (?, ?, ?, CURDATE(), ?, ?, 'pendiente')`,
                [labor_id, operario_id, supervisor_id, tiempo_estimado, prioridad]
            );

            const ruta_id = rutaResult.insertId;

            // Insertar productos en ruta_detalle con validación de stock
            for (const prod of productos) {
                // Verificar stock disponible en la ubicación seleccionada
                const [stockRows] = await db.query(
                    'SELECT cantidad FROM stock WHERE producto_id = ? AND ubicacion_id = ?',
                    [prod.producto_id, prod.ubicacion_id]
                );

                if (stockRows.length === 0 || stockRows[0].cantidad < prod.cantidad_requerida) {
                    throw new Error(`Stock insuficiente para producto ID ${prod.producto_id}`);
                }

                await db.query(
                    `INSERT INTO ruta_detalle 
                     (ruta_id, producto_id, cantidad_requerida, ubicacion_origen_id)
                     VALUES (?, ?, ?, ?)`,
                    [ruta_id, prod.producto_id, prod.cantidad_requerida, prod.ubicacion_id]
                );
            }

            // COMMIT - Persistir cambios
            await db.query('COMMIT');

            res.status(201).json({
                message: 'Ruta creada correctamente',
                ruta_id: ruta_id,
                labor_id: labor_id
            });

        } catch (error) {
            // ROLLBACK en caso de error
            await db.query('ROLLBACK');
            throw error;
        }

    } catch (error) {
        console.error('Error al crear ruta:', error);
        res.status(500).json({ 
            error: 'Error al crear la ruta',
            detalle: error.message 
        });
    }
};

/**
 * Actualiza el estado de una ruta (pendiente -> en_curso -> completada)
 * @route PUT /api/rutas/:ruta_id/estado
 * @param {number} ruta_id - ID de la ruta
 * @body {string} estado - Nuevo estado (en_curso, completada, cancelada)
 */
const actualizarEstadoRuta = async (req, res) => {
    try {
        const { ruta_id } = req.params;
        const { estado } = req.body;

        if (!estado) {
            return res.status(400).json({ error: 'El estado es requerido' });
        }

        // Verificar que la ruta existe
        const [rutaRows] = await db.query('SELECT * FROM rutas WHERE id = ?', [ruta_id]);

        if (rutaRows.length === 0) {
            return res.status(404).json({ error: 'Ruta no encontrada' });
        }

        const ruta = rutaRows[0];

        // Validar transiciones de estado según reglas de negocio
        if (estado === 'en_curso' && ruta.estado === 'pendiente') {
            // Iniciar ruta: registrar hora de inicio
            await db.query(
                'UPDATE rutas SET estado = ?, hora_inicio = NOW() WHERE id = ?',
                [estado, ruta_id]
            );
        } else if (estado === 'completada' && ruta.estado === 'en_curso') {
            // Completar ruta: calcular tiempo real transcurrido
            const tiempo_real = Math.round((new Date() - new Date(ruta.hora_inicio)) / 60000);
            await db.query(
                'UPDATE rutas SET estado = ?, hora_fin = NOW(), tiempo_real = ? WHERE id = ?',
                [estado, tiempo_real, ruta_id]
            );
        } else if (estado === 'cancelada') {
            // Cancelar ruta (permite cancelar desde cualquier estado activo)
            await db.query(
                'UPDATE rutas SET estado = ? WHERE id = ?',
                [estado, ruta_id]
            );
        } else {
            return res.status(400).json({ 
                error: 'Transición de estado no válida',
                estado_actual: ruta.estado,
                estado_solicitado: estado
            });
        }

        res.json({
            message: 'Estado actualizado correctamente',
            ruta_id: ruta_id,
            nuevo_estado: estado
        });

    } catch (error) {
        console.error('Error al actualizar estado:', error);
        res.status(500).json({ error: 'Error al actualizar el estado de la ruta' });
    }
};

module.exports = {
    getRutasActivas,
    getRutasByOperario,
    getRutaDetalle,
    crearRuta,
    actualizarEstadoRuta
};