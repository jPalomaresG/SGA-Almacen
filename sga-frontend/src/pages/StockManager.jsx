import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import './StockManager.css';

const StockManager = () => {
    const { usuario, logout } = useAuth();
    const [productos, setProductos] = useState([]);
    const [ubicaciones, setUbicaciones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showUbicacionModal, setShowUbicacionModal] = useState(false);
    const [editando, setEditando] = useState(null);
    const [editandoUbicacion, setEditandoUbicacion] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        nombre: '',
        descripcion: '',
        codigo_qr: '',
        ubicacion_id: '',
        cantidad: 0,
        stock_minimo: 5
    });
    const [ubicacionForm, setUbicacionForm] = useState({
        codigo: '',
        zona: '',
        pasillo: '',
        estante: '',
        nivel: '',
        descripcion: ''
    });

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            const [prodRes, ubicRes] = await Promise.all([
                api.get('/productos'),
                api.get('/ubicaciones')
            ]);
            console.log('Productos:', prodRes.data);
            console.log('Ubicaciones:', ubicRes.data);
            setProductos(prodRes.data);
            setUbicaciones(ubicRes.data);
        } catch (error) {
            console.error('Error cargando datos:', error);
            toast.error('Error al cargar datos');
        } finally {
            setLoading(false);
        }
    };

    const validarCodigoQR = (codigo) => {
        const regex = /^[0-9]{4}$/;
        if (!regex.test(codigo)) {
            return 'El código debe ser 4 dígitos (0001-9999)';
        }
        return null;
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleUbicacionChange = (e) => {
        const { name, value } = e.target;
        setUbicacionForm({
            ...ubicacionForm,
            [name]: value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const qrError = validarCodigoQR(formData.codigo_qr);
        if (qrError) {
            toast.error(qrError);
            return;
        }

        try {
            if (editando) {
                await api.put(`/productos/${editando.id}`, {
                    nombre: formData.nombre,
                    descripcion: formData.descripcion,
                    codigo_qr: formData.codigo_qr
                });
                
                await api.put('/productos/stock/actualizar', {
                    producto_id: editando.id,
                    ubicacion_id: formData.ubicacion_id,
                    cantidad: formData.cantidad,
                    stock_minimo: formData.stock_minimo
                });

                toast.success('Producto actualizado');
            } else {
                await api.post('/productos', {
                    nombre: formData.nombre,
                    descripcion: formData.descripcion,
                    codigo_qr: formData.codigo_qr,
                    ubicacion_id: formData.ubicacion_id,
                    cantidad: formData.cantidad,
                    stock_minimo: formData.stock_minimo
                });
                toast.success('Producto creado');
            }

            setShowModal(false);
            setEditando(null);
            setFormData({
                nombre: '',
                descripcion: '',
                codigo_qr: '',
                ubicacion_id: '',
                cantidad: 0,
                stock_minimo: 5
            });
            cargarDatos();

        } catch (error) {
            console.error('Error guardando producto:', error);
            toast.error(error.response?.data?.error || 'Error al guardar');
        }
    };

    const handleCrearUbicacion = async (e) => {
        e.preventDefault();
        
        try {
            if (editandoUbicacion) {
                await api.put(`/ubicaciones/${editandoUbicacion.id}`, ubicacionForm);
                toast.success('Ubicación actualizada');
            } else {
                await api.post('/ubicaciones', ubicacionForm);
                toast.success('Ubicación creada');
            }
            
            setShowUbicacionModal(false);
            setEditandoUbicacion(null);
            setUbicacionForm({
                codigo: '',
                zona: '',
                pasillo: '',
                estante: '',
                nivel: '',
                descripcion: ''
            });
            
            const ubicRes = await api.get('/ubicaciones');
            setUbicaciones(ubicRes.data);
            
        } catch (error) {
            console.error('Error guardando ubicación:', error);
            toast.error(error.response?.data?.error || 'Error al guardar');
        }
    };

    const handleEditar = (producto) => {
        setEditando(producto);
        setFormData({
            nombre: producto.nombre,
            descripcion: producto.descripcion,
            codigo_qr: producto.codigo_qr,
            ubicacion_id: producto.ubicacion_id || '',
            cantidad: producto.cantidad || 0,
            stock_minimo: producto.stock_minimo || 5
        });
        setShowModal(true);
    };

    const handleEditarUbicacion = (ubicacion) => {
        setEditandoUbicacion(ubicacion);
        setUbicacionForm({
            codigo: ubicacion.codigo,
            zona: ubicacion.zona || '',
            pasillo: ubicacion.pasillo || '',
            estante: ubicacion.estante || '',
            nivel: ubicacion.nivel || '',
            descripcion: ubicacion.descripcion || ''
        });
        setShowUbicacionModal(true);
    };

    const handleEliminarUbicacion = async (id) => {
        if (!confirm('¿Estás seguro de eliminar esta ubicación?')) return;
        
        try {
            await api.delete(`/ubicaciones/${id}`);
            toast.success('Ubicación eliminada');
            
            const ubicRes = await api.get('/ubicaciones');
            setUbicaciones(ubicRes.data);
        } catch (error) {
            console.error('Error eliminando ubicación:', error);
            toast.error(error.response?.data?.error || 'Error al eliminar');
        }
    };

    const productosFiltrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.codigo_qr.includes(searchTerm)
    );

    if (loading) {
        return <div className="loading">Cargando panel de stock...</div>;
    }

    return (
        <div className="stock-container">
            <Toaster position="top-right" />
            
            <header className="stock-header">
                <div>
                    <h1>Panel de Control de Stock</h1>
                    <p>Bienvenido, {usuario?.nombre} (Gestor de Stock)</p>
                </div>
                <div className="header-actions">
                    <button onClick={() => setShowModal(true)} className="btn-nuevo">
                        ➕ Nuevo Producto
                    </button>
                    <button onClick={() => setShowUbicacionModal(true)} className="btn-nuevo-ubicacion">
                        📍 Nueva Pick-in
                    </button>
                    <button onClick={logout} className="btn-logout">
                        Cerrar Sesión
                    </button>
                </div>
            </header>

            <div className="buscador">
                <input
                    type="text"
                    placeholder="🔍 Buscar producto por nombre o código..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Tabla de Productos */}
            <section className="section">
                <h2>Productos</h2>
                <div className="productos-table-container">
                    <table className="productos-table">
                        <thead>
                            <tr>
                                <th>ID (Código)</th>
                                <th>Nombre</th>
                                <th>Descripción</th>
                                <th>Ubicación</th>
                                <th>Stock</th>
                                <th>Stock Mínimo</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {productosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="no-data">
                                        No hay productos
                                    </td>
                                </tr>
                            ) : (
                                productosFiltrados.map(p => (
                                    <tr key={p.id}>
                                        <td className="codigo-qr">{p.codigo_qr}</td>
                                        <td>{p.nombre}</td>
                                        <td>{p.descripcion}</td>
                                        <td>
                                            <span className="ubicacion-badge">
                                                {p.ubicacion || 'Sin ubicación'}
                                            </span>
                                        </td>
                                        <td className={p.cantidad <= p.stock_minimo ? 'stock-bajo' : ''}>
                                            {p.cantidad || 0}
                                        </td>
                                        <td>{p.stock_minimo || 5}</td>
                                        <td>
                                            <button 
                                                onClick={() => handleEditar(p)}
                                                className="btn-editar"
                                            >
                                                ✏️ Editar
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Tabla de Ubicaciones */}
            <section className="section">
                <h2>Pick-in (Ubicaciones)</h2>
                <div className="ubicaciones-table-container">
                    <table className="productos-table">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Zona</th>
                                <th>Pasillo</th>
                                <th>Estante</th>
                                <th>Nivel</th>
                                <th>Descripción</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ubicaciones.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="no-data">
                                        No hay ubicaciones
                                    </td>
                                </tr>
                            ) : (
                                ubicaciones.map(u => (
                                    <tr key={u.id}>
                                        <td className="codigo-qr">{u.codigo}</td>
                                        <td>{u.zona || '-'}</td>
                                        <td>{u.pasillo || '-'}</td>
                                        <td>{u.estante || '-'}</td>
                                        <td>{u.nivel || '-'}</td>
                                        <td>{u.descripcion || '-'}</td>
                                        <td>
                                            <button 
                                                onClick={() => handleEditarUbicacion(u)}
                                                className="btn-editar"
                                                style={{marginRight: '5px'}}
                                            >
                                                ✏️
                                            </button>
                                            <button 
                                                onClick={() => handleEliminarUbicacion(u.id)}
                                                className="btn-eliminar"
                                            >
                                                🗑️
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Modal para productos */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>{editando ? 'Editar Producto' : 'Nuevo Producto'}</h2>
                        
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Código ID (4 dígitos):</label>
                                <input
                                    type="text"
                                    name="codigo_qr"
                                    value={formData.codigo_qr}
                                    onChange={handleInputChange}
                                    placeholder="0001"
                                    maxLength="4"
                                    pattern="[0-9]{4}"
                                    required
                                />
                                <small>Formato: 0001, 0002, ... 9999</small>
                            </div>

                            <div className="form-group">
                                <label>Nombre:</label>
                                <input
                                    type="text"
                                    name="nombre"
                                    value={formData.nombre}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Descripción:</label>
                                <textarea
                                    name="descripcion"
                                    value={formData.descripcion}
                                    onChange={handleInputChange}
                                    rows="3"
                                />
                            </div>

                            <div className="form-group">
                                <label>Ubicación (Pick-in):</label>
                                <select
                                    name="ubicacion_id"
                                    value={formData.ubicacion_id}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="">Seleccionar ubicación</option>
                                    {ubicaciones.map(u => (
                                        <option key={u.id} value={u.id}>
                                            {u.codigo} - {u.descripcion || u.zona || 'Sin descripción'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Cantidad:</label>
                                    <input
                                        type="number"
                                        name="cantidad"
                                        value={formData.cantidad}
                                        onChange={handleInputChange}
                                        min="0"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Stock Mínimo:</label>
                                    <input
                                        type="number"
                                        name="stock_minimo"
                                        value={formData.stock_minimo}
                                        onChange={handleInputChange}
                                        min="1"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setShowModal(false);
                                        setEditando(null);
                                    }}
                                    className="btn-cancelar"
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-guardar">
                                    {editando ? 'Actualizar' : 'Guardar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal para ubicaciones */}
            {showUbicacionModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>{editandoUbicacion ? 'Editar Ubicación' : 'Nueva Ubicación Pick-in'}</h2>
                        
                        <form onSubmit={handleCrearUbicacion}>
                            <div className="form-group">
                                <label>Código (PICK-XXX):</label>
                                <input
                                    type="text"
                                    name="codigo"
                                    value={ubicacionForm.codigo}
                                    onChange={handleUbicacionChange}
                                    placeholder="PICK-001"
                                    pattern="PICK-[0-9]{3}"
                                    disabled={editandoUbicacion}
                                    required
                                />
                                <small>Formato: PICK-001, PICK-002, etc.</small>
                            </div>

                            <div className="form-group">
                                <label>Zona:</label>
                                <input
                                    type="text"
                                    name="zona"
                                    value={ubicacionForm.zona}
                                    onChange={handleUbicacionChange}
                                    placeholder="Ej: Picking, Almacén Norte"
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Pasillo:</label>
                                    <input
                                        type="text"
                                        name="pasillo"
                                        value={ubicacionForm.pasillo}
                                        onChange={handleUbicacionChange}
                                        placeholder="A, B, C..."
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Estante:</label>
                                    <input
                                        type="text"
                                        name="estante"
                                        value={ubicacionForm.estante}
                                        onChange={handleUbicacionChange}
                                        placeholder="01, 02..."
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Nivel:</label>
                                    <input
                                        type="number"
                                        name="nivel"
                                        value={ubicacionForm.nivel}
                                        onChange={handleUbicacionChange}
                                        placeholder="1, 2, 3..."
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Descripción:</label>
                                <textarea
                                    name="descripcion"
                                    value={ubicacionForm.descripcion}
                                    onChange={handleUbicacionChange}
                                    rows="3"
                                    placeholder="Descripción de la ubicación"
                                />
                            </div>

                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setShowUbicacionModal(false);
                                        setEditandoUbicacion(null);
                                    }}
                                    className="btn-cancelar"
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-guardar">
                                    {editandoUbicacion ? 'Actualizar' : 'Guardar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockManager;