import React, { useState, useEffect } from 'react';
import GraficasDesempeno from '../components/GraficasDesempeno';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
    const { usuario, logout } = useAuth();
    const [desempeno, setDesempeno] = useState(null);
    const [rutasActivas, setRutasActivas] = useState([]);
    const [alertas, setAlertas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
    const [showGraficas, setShowGraficas] = useState(true);

    useEffect(() => {
        cargarDatos();
    }, [fecha]);

    const cargarDatos = async () => {
        setLoading(true);
        try {
            // Cargar desempeño del día
            const desempenoRes = await api.get(`/desempeno/diario?fecha=${fecha}`);
            setDesempeno(desempenoRes.data);

            // Cargar rutas activas
            const rutasRes = await api.get('/rutas/activas');
            setRutasActivas(rutasRes.data);

            // Cargar alertas pendientes
            const alertasRes = await api.get('/alertas/pendientes');
            setAlertas(alertasRes.data);
        } catch (error) {
            console.error('Error cargando datos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
    };


    if (loading) {
        return <div className="loading">Cargando dashboard...</div>;
    }

    return (
        <div className="dashboard">
            {/* Header con botones */}
            <header className="dashboard-header">
                <div className="header-title">
                    <h1>SGA Almacén - Panel de Supervisor</h1>
                    <p>Bienvenido, {usuario?.nombre}</p>
                </div>
                <div className="header-actions">
                    <button 
                        onClick={() => setShowGraficas(!showGraficas)} 
                        className="btn-graficas"
                    >
                        {showGraficas ? 'Ocultar Gráficas' : 'Mostrar Gráficas'}
                    </button>

                    <button 
    onClick={() => window.location.href = '/usuarios'} 
    className="btn-usuarios"
>
    Gestionar Usuarios
</button>
                    <button 
    onClick={() => window.location.href = '/labores'} 
    className="btn-labores"
>
    Gestión de Labores
</button>
                    <button onClick={handleLogout} className="btn-logout">
                        Cerrar Sesión
                    </button>
                </div>
            </header>

            {/* Selector de fecha */}
            <div className="fecha-selector">
                <label>Fecha:</label>
                <input 
                    type="date" 
                    value={fecha} 
                    onChange={(e) => setFecha(e.target.value)}
                />
            </div>

            {/* Tabla de Desempeño (Excel) */}
            <section className="section">
                <h2>Desempeño de Operarios</h2>
                {desempeno && (
                    <div className="tabla-container">
                        <table className="tabla-desempeno">
                            <thead>
                                <tr>
                                    <th>Hora</th>
                                    {desempeno.operarios.map(op => (
                                        <th key={op}>{op}</th>
                                    ))}
                                    <th>Total Hora</th>
                                </tr>
                            </thead>
                            <tbody>
                                {desempeno.datos.map((fila, index) => (
                                    <tr key={index} className={fila.operario === 'TOTAL' ? 'total-fila' : ''}>
                                        <td>{fila.hora}</td>
                                        {desempeno.operarios.map(op => (
                                            <td key={op}>{fila[op] || 0}</td>
                                        ))}
                                        <td>
                                            {desempeno.operarios.reduce((sum, op) => sum + (fila[op] || 0), 0)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Gráficas de Desempeño (condicionales) */}
            {showGraficas && desempeno && (
                <section className="section">
                    <h2>Gráficas de Desempeño</h2>
                    <GraficasDesempeno 
                        desempeno={desempeno} 
                        operarios={desempeno?.operarios || []} 
                    />
                </section>
            )}

            {/* Rutas Activas */}
            <section className="section">
                <h2>Rutas Activas</h2>
                <div className="rutas-grid">
                    {rutasActivas.length === 0 ? (
                        <p className="no-data">No hay rutas activas</p>
                    ) : (
                        rutasActivas.map(ruta => (
                            <div key={ruta.id} className="ruta-card">
                                <div className="ruta-header">
                                    <span className="labor-id">{ruta.labor_id}</span>
                                    <span className={`estado ${ruta.estado}`}>{ruta.estado}</span>
                                </div>
                                <div className="ruta-body">
                                    <p><strong>Operario:</strong> {ruta.operario}</p>
                                    <p><strong>Productos:</strong> {ruta.total_productos}</p>
                                    <p><strong>Unidades:</strong> {ruta.unidades_extraidas}/{ruta.unidades_totales}</p>
                                    <div className="progreso">
                                        <div className="barra-progreso" style={{width: `${ruta.porcentaje_completado}%`}}></div>
                                        <span>{ruta.porcentaje_completado}%</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>

            {/* Alertas */}
            <section className="section">
                <h2>Alertas Pendientes</h2>
                <div className="alertas-lista">
                    {alertas.length === 0 ? (
                        <p className="no-data">No hay alertas pendientes</p>
                    ) : (
                        alertas.map(alerta => (
                            <div key={alerta.id} className={`alerta-item ${alerta.tipo}`}>
                                <div className="alerta-header">
                                    <span className="alerta-tipo">{alerta.tipo}</span>
                                    <span className="alerta-fecha">
                                        {new Date(alerta.created_at).toLocaleString()}
                                    </span>
                                </div>
                                <p className="alerta-titulo">{alerta.titulo}</p>
                                <p className="alerta-descripcion">{alerta.descripcion}</p>
                            </div>
                        ))
                    )}
                </div>
            </section>

        </div>
    );
};

export default Dashboard;