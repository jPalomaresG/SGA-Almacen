import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import './Labores.css';

const Labores = () => {
    const { usuario } = useAuth();
    const [labores, setLabores] = useState([]);
    const [operarios, setOperarios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtro, setFiltro] = useState('todas'); // 'todas', 'pendientes', 'completadas', 'asignadas'
    const [selectedLabor, setSelectedLabor] = useState(null);
    const [showAsignarModal, setShowAsignarModal] = useState(false);

    useEffect(() => {
        cargarLabores();
        cargarOperarios();
    }, []);

    const cargarLabores = async () => {
        try {
            const response = await api.get('/labores');
            setLabores(response.data);
        } catch (error) {
            console.error('Error cargando labores:', error);
        } finally {
            setLoading(false);
        }
    };

    const cargarOperarios = async () => {
        try {
            const response = await api.get('/usuarios/rol/operario');
            setOperarios(response.data);
        } catch (error) {
            console.error('Error cargando operarios:', error);
        }
    };

    const asignarLabor = async (laborId, operarioId) => {
        try {
            await api.post('/labores/asignar', {
                labor_id: laborId,
                operario_id: operarioId,
                supervisor_id: usuario.id
            });
            alert('Labor asignada correctamente');
            setShowAsignarModal(false);
            cargarLabores();
        } catch (error) {
            console.error('Error asignando labor:', error);
            alert('Error al asignar la labor');
        }
    };

    const completarLabor = async (laborId) => {
        if (!confirm('¿Marcar esta labor como completada?')) return;
        
        try {
            await api.put(`/labores/${laborId}/completar`);
            alert('Labor completada');
            cargarLabores();
        } catch (error) {
            console.error('Error completando labor:', error);
        }
    };

    const filtrarLabores = () => {
        switch (filtro) {
            case 'pendientes':
                return labores.filter(l => l.estado === 'pendiente' && !l.ruta_id);
            case 'asignadas':
                return labores.filter(l => l.ruta_id);
            case 'completadas':
                return labores.filter(l => l.estado === 'completada');
            default:
                return labores;
        }
    };

    const getEstadoBadge = (labor) => {
        if (labor.estado === 'completada') {
            return <span className="badge completada">Completada</span>;
        }
        if (labor.ruta_id) {
            return <span className="badge en-curso">En curso</span>;
        }
        return <span className="badge pendiente">Pendiente</span>;
    };

    if (loading) {
        return <div className="loading">Cargando labores...</div>;
    }

    const laboresFiltradas = filtrarLabores();

    return (
        <div className="labores-container">
            <header className="labores-header">
                <h1>Gestión de Labores</h1>
                <div className="filtros">
                    <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                        <option value="todas">Todas las labores</option>
                        <option value="pendientes">Pendientes de asignar</option>
                        <option value="asignadas">Asignadas</option>
                        <option value="completadas">Completadas</option>
                    </select>
                </div>
            </header>

            <div className="labores-grid">
                {laboresFiltradas.length === 0 ? (
                    <p className="no-data">No hay labores para mostrar</p>
                ) : (
                    laboresFiltradas.map(labor => (
                        <div key={labor.id} className={`labor-card ${labor.estado}`}>
                            <div className="labor-header">
                                <h3>Labor #{labor.id}</h3>
                                {getEstadoBadge(labor)}
                            </div>
                            
                            <div className="labor-info">
                                <p className="fecha">
                                    <strong>Creada:</strong> {new Date(labor.fecha_creacion).toLocaleString()}
                                </p>
                                {labor.fecha_completado && (
                                    <p className="fecha">
                                        <strong>Completada:</strong> {new Date(labor.fecha_completado).toLocaleString()}
                                    </p>
                                )}
                                <p className="creado-por">
                                    <strong>Creada por:</strong> {labor.creado_por_nombre || 'Desconocido'}
                                </p>
                            </div>

                            <div className="labor-productos">
                                <h4>Productos:</h4>
                                <ul>
                                    {labor.productos && labor.productos.split(', ').map((prod, i) => (
                                        <li key={i}>{prod}</li>
                                    ))}
                                </ul>
                            </div>

                            {labor.ruta_id && (
                                <div className="labor-asignacion">
                                    <h4>Asignación:</h4>
                                    <p><strong>Operario:</strong> {labor.operario_nombre}</p>
                                    <p><strong>Ruta:</strong> #{labor.ruta_id}</p>
                                    <p><strong>Progreso:</strong> {labor.porcentaje_completado || 0}%</p>
                                </div>
                            )}

                            <div className="labor-actions">
                                {!labor.ruta_id && labor.estado !== 'completada' && (
                                    <button 
                                        onClick={() => {
                                            setSelectedLabor(labor);
                                            setShowAsignarModal(true);
                                        }}
                                        className="btn-asignar"
                                    >
                                        Asignar a Operario
                                    </button>
                                )}
                                
                                {labor.ruta_id && labor.estado !== 'completada' && (
                                    <button 
                                        onClick={() => completarLabor(labor.id)}
                                        className="btn-completar"
                                    >
                                        Marcar como Completada
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal de Asignación */}
            {showAsignarModal && selectedLabor && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Asignar Labor #{selectedLabor.id}</h3>
                        
                        <div className="modal-body">
                            <p><strong>Productos:</strong> {selectedLabor.productos}</p>
                            
                            <div className="form-group">
                                <label>Seleccionar Operario:</label>
                                <select id="operarioSelect" className="operario-select">
                                    <option value="">-- Seleccionar --</option>
                                    {operarios.map(op => (
                                        <option key={op.id} value={op.id}>
                                            {op.nombre_completo}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button onClick={() => setShowAsignarModal(false)} className="btn-cancelar">
                                Cancelar
                            </button>
                            <button 
                                onClick={() => {
                                    const select = document.getElementById('operarioSelect');
                                    if (select.value) {
                                        asignarLabor(selectedLabor.id, parseInt(select.value));
                                    } else {
                                        alert('Selecciona un operario');
                                    }
                                }}
                                className="btn-guardar"
                            >
                                Asignar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Labores;