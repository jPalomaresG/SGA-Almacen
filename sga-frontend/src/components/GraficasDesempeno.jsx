import React from 'react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#667eea', '#764ba2', '#ff6b6b', '#4ecdc4', '#45b7d1'];

const GraficasDesempeno = ({ desempeno, operarios }) => {
    if (!desempeno || !desempeno.datos) return null;

    // Preparar datos para gráfica de líneas (evolución por hora)
    const datosLineas = desempeno.datos.filter(d => d.operario !== 'TOTAL').map(fila => {
        const nuevaFila = { hora: fila.hora };
        operarios.forEach(op => {
            nuevaFila[op] = fila[op] || 0;
        });
        return nuevaFila;
    });

    // Preparar datos para gráfica de barras (totales por operario)
    const filaTotal = desempeno.datos.find(d => d.operario === 'TOTAL');
    const datosBarras = operarios.map(op => ({
        name: op,
        extracciones: filaTotal ? filaTotal[op] : 0
    }));

    // Datos para gráfica de pastel (distribución)
    const datosPastel = operarios.map(op => ({
        name: op,
        value: filaTotal ? filaTotal[op] : 0
    }));

    return (
        <div className="graficas-container">
            <div className="grafica-card">
                <h3>Evolución por Hora</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={datosLineas}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="hora" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {operarios.map((op, index) => (
                            <Line
                                key={op}
                                type="monotone"
                                dataKey={op}
                                stroke={COLORS[index % COLORS.length]}
                                strokeWidth={2}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>

            <div className="grafica-card">
                <h3>Total por Operario</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={datosBarras}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="extracciones" fill="#667eea">
                            {datosBarras.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="grafica-card">
                <h3>Distribución de Extracciones</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie
                            data={datosPastel}
                            cx="50%"
                            cy="50%"
                            labelLine={true}
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                        >
                            {datosPastel.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default GraficasDesempeno;