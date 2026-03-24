/**
 * Módulo de controlador de desempeño
 * Gestiona consultas de productividad de operarios para reportes tipo Excel
 * Proporciona datos en formato tabular para visualización de supervisores
 */

const db = require('../config/db');

/**
 * Obtiene el desempeño diario formateado como tabla (horas vs operarios)
 * @route GET /api/desempeno/diario
 * @param {string} fecha - Opcional: Fecha en formato YYYY-MM-DD (por defecto fecha actual)
 * @returns {Object} Datos transformados con filas por hora y columnas por operario, más totales
 */
const getDesempenoDiario = async (req, res) => {
    try {
        const { fecha } = req.query;
        
        // Si no se proporciona fecha, usar la fecha actual
        const fechaConsulta = fecha || new Date().toISOString().split('T')[0];
        
        // Consulta para obtener los datos en formato normalizado
        const [rows] = await db.query(
            `SELECT 
                d.hora,
                u.nombre_completo AS operario,
                d.extracciones_realizadas
             FROM desempeno_diario d
             JOIN usuarios u ON d.usuario_id = u.id
             WHERE d.fecha = ? AND u.rol_id = 3
             ORDER BY d.hora, u.nombre_completo`,
            [fechaConsulta]
        );
        
        // Transformación a formato pivote: horas como filas, operarios como columnas
        const tabla = {};
        const operarios = new Set();
        
        rows.forEach(row => {
            const hora = row.hora.substring(0, 5); // Formato HH:MM
            if (!tabla[hora]) {
                tabla[hora] = {};
            }
            tabla[hora][row.operario] = row.extracciones_realizadas;
            operarios.add(row.operario);
        });
        
        // Convertir a array para la respuesta en formato tabla
        const resultado = [];
        const listaOperarios = Array.from(operarios).sort();
        
        // Crear filas por hora
        Object.keys(tabla).sort().forEach(hora => {
            const fila = { hora };
            listaOperarios.forEach(operario => {
                fila[operario] = tabla[hora][operario] || 0;
            });
            resultado.push(fila);
        });
        
        // Calcular totales por operario (fila de resumen)
        const totales = { operario: 'TOTAL' };
        listaOperarios.forEach(operario => {
            let total = 0;
            Object.keys(tabla).forEach(hora => {
                total += tabla[hora][operario] || 0;
            });
            totales[operario] = total;
        });
        
        resultado.push(totales);
        
        res.json({
            fecha: fechaConsulta,
            datos: resultado,
            operarios: listaOperarios
        });
        
    } catch (error) {
        console.error('Error al obtener desempeño:', error);
        res.status(500).json({ error: 'Error al obtener datos de desempeño' });
    }
};

/**
 * Obtiene un resumen agregado de desempeño por operario
 * @route GET /api/desempeno/resumen
 * @param {string} fecha - Opcional: Fecha en formato YYYY-MM-DD (por defecto fecha actual)
 * @returns {Object} Resumen con total de extracciones y horas trabajadas por operario
 */
const getResumenDesempeno = async (req, res) => {
    try {
        const { fecha } = req.query;
        const fechaConsulta = fecha || new Date().toISOString().split('T')[0];
        
        const [rows] = await db.query(
            `SELECT 
                u.nombre_completo AS operario,
                SUM(d.extracciones_realizadas) AS total_extracciones,
                COUNT(DISTINCT d.hora) AS horas_trabajadas
             FROM desempeno_diario d
             JOIN usuarios u ON d.usuario_id = u.id
             WHERE d.fecha = ? AND u.rol_id = 3
             GROUP BY u.id, u.nombre_completo
             ORDER BY u.nombre_completo`,
            [fechaConsulta]
        );
        
        res.json({
            fecha: fechaConsulta,
            resumen: rows
        });
        
    } catch (error) {
        console.error('Error al obtener resumen:', error);
        res.status(500).json({ error: 'Error al obtener resumen de desempeño' });
    }
};

module.exports = {
    getDesempenoDiario,
    getResumenDesempeno
};