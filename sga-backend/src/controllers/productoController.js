/**
 * Módulo de controlador de productos
 * Gestiona el catálogo de productos, stock y ubicaciones
 * Proporciona endpoints para administración y consulta pública
 */

const db = require('../config/db');

/**
 * Obtiene todos los productos para administración (con stock por ubicación)
 * @route GET /api/productos
 * @returns {Array} Lista completa de productos con stock detallado
 */
const getAllProductos = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT p.id, p.codigo_qr, p.nombre, p.descripcion, 
                    s.cantidad, u.codigo AS ubicacion, s.stock_minimo
             FROM productos p
             LEFT JOIN stock s ON p.id = s.producto_id
             LEFT JOIN ubicaciones u ON s.ubicacion_id = u.id
             WHERE p.activo = 1
             ORDER BY p.nombre`
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener productos:', error);
        res.status(500).json({ error: 'Error al obtener productos' });
    }
};

/**
 * Busca un producto por ID o código QR
 * @route GET /api/productos/:id
 * @param {string|number} id - ID numérico o código QR de 4 dígitos
 * @returns {Object} Datos del producto encontrado
 */
const getProductoById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [rows] = await db.query(
            `SELECT p.id, p.codigo_qr, p.nombre, p.descripcion,
                    s.cantidad, u.codigo AS ubicacion, s.stock_minimo
             FROM productos p
             LEFT JOIN stock s ON p.id = s.producto_id
             LEFT JOIN ubicaciones u ON s.ubicacion_id = u.id
             WHERE (p.id = ? OR p.codigo_qr = ?) AND p.activo = 1`,
            [id, id]
        );
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error al buscar producto:', error);
        res.status(500).json({ error: 'Error al buscar producto' });
    }
};

/**
 * Obtiene productos disponibles para el público (solo con stock > 0)
 * @route GET /api/productos/publicos
 * @returns {Array} Productos con stock total agregado
 */
const getProductosPublicos = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT p.id, p.codigo_qr, p.nombre, p.descripcion, p.imagen_url,
                    SUM(s.cantidad) as cantidad_total
             FROM productos p
             LEFT JOIN stock s ON p.id = s.producto_id
             WHERE p.activo = 1
             GROUP BY p.id
             HAVING cantidad_total > 0
             ORDER BY p.nombre`
        );
        
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener productos públicos:', error);
        res.status(500).json({ error: 'Error al obtener productos' });
    }
};

/**
 * Crea un nuevo producto con su stock inicial
 * @route POST /api/productos
 * @body {string} nombre - Nombre del producto
 * @body {string} descripcion - Descripción detallada
 * @body {string} codigo_qr - Código de 4 dígitos (0001-9999)
 * @body {number} ubicacion_id - ID de la ubicación inicial
 * @body {number} cantidad - Cantidad inicial en stock
 * @body {number} stock_minimo - Stock mínimo para alertas (por defecto 5)
 */
const crearProducto = async (req, res) => {
    try {
        const { nombre, descripcion, codigo_qr, ubicacion_id, cantidad, stock_minimo } = req.body;

        // Validar formato de código QR: 4 dígitos numéricos
        const qrRegex = /^[0-9]{4}$/;
        if (!qrRegex.test(codigo_qr)) {
            return res.status(400).json({ 
                error: 'El código debe ser 4 dígitos (0001-9999)' 
            });
        }

        // Verificar que no exista un producto con el mismo código QR
        const [existente] = await db.query(
            'SELECT id FROM productos WHERE codigo_qr = ?',
            [codigo_qr]
        );

        if (existente.length > 0) {
            return res.status(400).json({ 
                error: 'Ya existe un producto con ese código' 
            });
        }

        // Verificar que la ubicación existe
        const [ubicacion] = await db.query(
            'SELECT id FROM ubicaciones WHERE id = ?',
            [ubicacion_id]
        );

        if (ubicacion.length === 0) {
            return res.status(400).json({ 
                error: 'La ubicación no existe' 
            });
        }

        // INICIAR TRANSACCIÓN
        await db.query('START TRANSACTION');

        try {
            // Insertar producto
            const [result] = await db.query(
                `INSERT INTO productos (codigo_qr, nombre, descripcion, activo)
                 VALUES (?, ?, ?, 1)`,
                [codigo_qr, nombre, descripcion]
            );

            const producto_id = result.insertId;

            // Insertar stock inicial
            await db.query(
                `INSERT INTO stock (producto_id, ubicacion_id, cantidad, stock_minimo)
                 VALUES (?, ?, ?, ?)`,
                [producto_id, ubicacion_id, cantidad, stock_minimo || 5]
            );

            await db.query('COMMIT');

            res.status(201).json({
                message: 'Producto creado correctamente',
                producto_id
            });

        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }

    } catch (error) {
        console.error('Error creando producto:', error);
        res.status(500).json({ error: 'Error al crear producto' });
    }
};

/**
 * Actualiza datos de un producto existente
 * @route PUT /api/productos/:id
 * @param {number} id - ID del producto a actualizar
 * @body {string} nombre - Nombre actualizado
 * @body {string} descripcion - Descripción actualizada
 * @body {string} codigo_qr - Código QR actualizado (opcional)
 */
const actualizarProducto = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, codigo_qr } = req.body;

        // Validar código QR si se está actualizando
        if (codigo_qr) {
            const qrRegex = /^[0-9]{4}$/;
            if (!qrRegex.test(codigo_qr)) {
                return res.status(400).json({ 
                    error: 'El código debe ser 4 dígitos (0001-9999)' 
                });
            }
        }

        await db.query(
            `UPDATE productos 
             SET nombre = ?, descripcion = ?, codigo_qr = ?
             WHERE id = ?`,
            [nombre, descripcion, codigo_qr, id]
        );

        res.json({ message: 'Producto actualizado' });

    } catch (error) {
        console.error('Error actualizando producto:', error);
        res.status(500).json({ error: 'Error al actualizar producto' });
    }
};

/**
 * Actualiza el stock de un producto en una ubicación específica
 * @route PUT /api/productos/stock
 * @body {number} producto_id - ID del producto
 * @body {number} ubicacion_id - ID de la ubicación
 * @body {number} cantidad - Nueva cantidad
 * @body {number} stock_minimo - Nuevo stock mínimo (opcional)
 */
const actualizarStock = async (req, res) => {
    try {
        const { producto_id, ubicacion_id, cantidad, stock_minimo } = req.body;

        // Verificar si ya existe stock para ese producto en esa ubicación
        const [existente] = await db.query(
            'SELECT id FROM stock WHERE producto_id = ? AND ubicacion_id = ?',
            [producto_id, ubicacion_id]
        );

        if (existente.length > 0) {
            // Actualizar registro existente
            await db.query(
                `UPDATE stock 
                 SET cantidad = ?, stock_minimo = ?
                 WHERE producto_id = ? AND ubicacion_id = ?`,
                [cantidad, stock_minimo, producto_id, ubicacion_id]
            );
        } else {
            // Insertar nuevo registro de stock
            await db.query(
                `INSERT INTO stock (producto_id, ubicacion_id, cantidad, stock_minimo)
                 VALUES (?, ?, ?, ?)`,
                [producto_id, ubicacion_id, cantidad, stock_minimo]
            );
        }

        res.json({ message: 'Stock actualizado correctamente' });

    } catch (error) {
        console.error('Error actualizando stock:', error);
        res.status(500).json({ error: 'Error al actualizar stock' });
    }
};

/**
 * Obtiene todas las ubicaciones disponibles
 * @route GET /api/productos/ubicaciones
 * @returns {Array} Lista de ubicaciones activas ordenadas por código
 */
const getUbicaciones = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, codigo, zona, descripcion 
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

module.exports = {
    getAllProductos,
    getProductoById,
    getProductosPublicos,
    crearProducto,
    actualizarProducto,
    actualizarStock,
    getUbicaciones
};