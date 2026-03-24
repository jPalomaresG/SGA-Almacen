/**
 * Módulo de controlador de ubicaciones (Pick-in)
 * Gestiona los puntos de almacenamiento físico donde se ubican los productos
 * Administra el ciclo de vida de ubicaciones con formato estandarizado
 */

const db = require('../config/db');

/**
 * Obtiene todas las ubicaciones activas
 * @route GET /api/ubicaciones
 * @returns {Array} Lista de ubicaciones con datos de ubicación física detallados
 */
const getUbicaciones = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, codigo, zona, pasillo, estante, nivel, descripcion, activo
             FROM ubicaciones 
             WHERE activo = 1
             ORDER BY codigo`
        );
        res.json(rows);
    } catch (error) {
        console.error('Error obteniendo ubicaciones:', error);
        res.status(500).json({ error: 'Error al obtener ubicaciones' });
    }
};

/**
 * Crea una nueva ubicación (Pick-in)
 * @route POST /api/ubicaciones
 * @body {string} codigo - Código con formato PICK-XXX (ej: PICK-001)
 * @body {string} zona - Zona de almacenamiento
 * @body {string} pasillo - Número o nombre del pasillo
 * @body {string} estante - Identificador del estante
 * @body {string} nivel - Nivel dentro del estante
 * @body {string} descripcion - Descripción adicional (opcional)
 */
const crearUbicacion = async (req, res) => {
    try {
        const { codigo, zona, pasillo, estante, nivel, descripcion } = req.body;

        // Validar formato de código: PICK-XXX (XXX son 3 dígitos)
        const pickRegex = /^PICK-[0-9]{3}$/;
        if (!pickRegex.test(codigo)) {
            return res.status(400).json({ 
                error: 'El código debe tener formato PICK-001, PICK-002, etc.' 
            });
        }

        // Verificar que no exista otra ubicación con el mismo código
        const [existente] = await db.query(
            'SELECT id FROM ubicaciones WHERE codigo = ?',
            [codigo]
        );

        if (existente.length > 0) {
            return res.status(400).json({ 
                error: 'Ya existe una ubicación con ese código' 
            });
        }

        const [result] = await db.query(
            `INSERT INTO ubicaciones (codigo, zona, pasillo, estante, nivel, descripcion, activo)
             VALUES (?, ?, ?, ?, ?, ?, 1)`,
            [codigo, zona, pasillo, estante, nivel, descripcion]
        );

        res.status(201).json({
            message: 'Ubicación creada correctamente',
            ubicacion_id: result.insertId,
            codigo: codigo
        });

    } catch (error) {
        console.error('Error creando ubicación:', error);
        res.status(500).json({ error: 'Error al crear ubicación' });
    }
};

/**
 * Actualiza los datos de una ubicación existente
 * @route PUT /api/ubicaciones/:id
 * @param {number} id - ID de la ubicación
 * @body {string} zona - Zona actualizada
 * @body {string} pasillo - Pasillo actualizado
 * @body {string} estante - Estante actualizado
 * @body {string} nivel - Nivel actualizado
 * @body {string} descripcion - Descripción actualizada
 * @body {boolean} activo - Estado de activación
 */
const actualizarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;
        const { zona, pasillo, estante, nivel, descripcion, activo } = req.body;

        await db.query(
            `UPDATE ubicaciones 
             SET zona = ?, pasillo = ?, estante = ?, nivel = ?, descripcion = ?, activo = ?
             WHERE id = ?`,
            [zona, pasillo, estante, nivel, descripcion, activo, id]
        );

        res.json({ message: 'Ubicación actualizada correctamente' });

    } catch (error) {
        console.error('Error actualizando ubicación:', error);
        res.status(500).json({ error: 'Error al actualizar ubicación' });
    }
};

/**
 * Elimina (desactiva) una ubicación
 * Solo permite desactivar si no tiene productos asignados en stock
 * @route DELETE /api/ubicaciones/:id
 * @param {number} id - ID de la ubicación a eliminar
 */
const eliminarUbicacion = async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar si la ubicación tiene productos asignados
        const [stock] = await db.query(
            'SELECT COUNT(*) as total FROM stock WHERE ubicacion_id = ?',
            [id]
        );

        if (stock[0].total > 0) {
            return res.status(400).json({ 
                error: 'No se puede eliminar la ubicación porque tiene productos asignados' 
            });
        }

        // Desactivar ubicación en lugar de eliminar físicamente (soft delete)
        await db.query(
            'UPDATE ubicaciones SET activo = 0 WHERE id = ?',
            [id]
        );

        res.json({ message: 'Ubicación desactivada correctamente' });

    } catch (error) {
        console.error('Error eliminando ubicación:', error);
        res.status(500).json({ error: 'Error al eliminar ubicación' });
    }
};

module.exports = {
    getUbicaciones,
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion
};