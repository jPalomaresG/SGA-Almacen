    import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import './Usuarios.css';

const Usuarios = () => {
    const { usuario } = useAuth();
    const [usuarios, setUsuarios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editando, setEditando] = useState(null);
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        nombre_completo: '',
        email: '',
        rol: 'operario' // Por defecto operario
    });

    useEffect(() => {
        cargarUsuarios();
    }, []);

    const cargarUsuarios = async () => {
        try {
            // Root ve todos, supervisor solo ve operarios
            const url = usuario?.rol === 'root' ? '/usuarios' : '/usuarios?rol=operario';
            const response = await api.get(url);
            setUsuarios(response.data);
        } catch (error) {
            console.error('Error cargando usuarios:', error);
            toast.error('Error al cargar usuarios');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            const dataToSend = {
                ...formData,
                creado_por_id: usuario.id,
                rol: editando ? editando.rol : formData.rol
            };

            if (editando) {
                await api.put(`/usuarios/${editando.id}`, {
                    nombre_completo: formData.nombre_completo,
                    email: formData.email,
                    activo: true,
                    modificado_por_id: usuario.id
                });
                toast.success('Usuario actualizado');
            } else {
                await api.post('/usuarios', dataToSend);
                toast.success('Usuario creado correctamente');
            }
            
            setShowModal(false);
            setEditando(null);
            setFormData({
                username: '',
                password: '',
                nombre_completo: '',
                email: '',
                rol: 'operario'
            });
            cargarUsuarios();
            
        } catch (error) {
            console.error('Error guardando usuario:', error);
            toast.error(error.response?.data?.error || 'Error al guardar');
        }
    };

    const handleEliminar = async (userId, username) => {
        if (!confirm(`¿Estás seguro de eliminar al usuario ${username}?`)) return;
        
        try {
            await api.delete(`/usuarios/${userId}`, {
                data: { eliminado_por_id: usuario.id }
            });
            toast.success('Usuario eliminado');
            cargarUsuarios();
        } catch (error) {
            console.error('Error eliminando usuario:', error);
            toast.error(error.response?.data?.error || 'Error al eliminar');
        }
    };

    const handleEditar = (user) => {
        setEditando(user);
        setFormData({
            username: user.username,
            nombre_completo: user.nombre_completo,
            email: user.email || '',
            rol: user.rol
        });
        setShowModal(true);
    };

    if (loading) {
        return <div className="loading">Cargando usuarios...</div>;
    }

    return (
        <div className="usuarios-container">
            <Toaster position="top-right" />
            
            <header className="usuarios-header">
                <div>
                    <h1>Gestión de Usuarios</h1>
                    <p>Bienvenido, {usuario?.nombre} ({usuario?.rol})</p>
                </div>
                <div className="header-actions">
                    <button onClick={() => setShowModal(true)} className="btn-nuevo">
                        ➕ Nuevo Usuario
                    </button>
                    <button onClick={() => window.location.href = '/dashboard'} className="btn-volver">
                        ← Volver al Dashboard
                    </button>
                </div>
            </header>

            <div className="usuarios-info">
                <p className="info-text">
                    {usuario?.rol === 'root' 
                        ? 'Como root puedes crear y eliminar SUPERVISORES y OPERARIOS'
                        : 'Como supervisor puedes crear y eliminar OPERARIOS'}
                </p>
            </div>

            <div className="usuarios-table-container">
                <table className="usuarios-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Usuario</th>
                            <th>Nombre Completo</th>
                            <th>Email</th>
                            <th>Rol</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {usuarios.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="no-data">
                                    No hay usuarios para mostrar
                                </td>
                            </tr>
                        ) : (
                            usuarios.map(u => (
                                <tr key={u.id}>
                                    <td>{u.id}</td>
                                    <td>{u.username}</td>
                                    <td>{u.nombre_completo}</td>
                                    <td>{u.email || '-'}</td>
                                    <td>
                                        <span className={`rol-badge ${u.rol}`}>
                                            {u.rol}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`estado-badge ${u.activo ? 'activo' : 'inactivo'}`}>
                                            {u.activo ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td>
                                        <button 
                                            onClick={() => handleEditar(u)}
                                            className="btn-editar"
                                            disabled={u.id === usuario.id} // No puede editarse a sí mismo
                                        >
                                            ✏️
                                        </button>
                                        <button 
                                            onClick={() => handleEliminar(u.id, u.username)}
                                            className="btn-eliminar"
                                            disabled={
                                                u.id === usuario.id || // No puede eliminarse a sí mismo
                                                (usuario.rol === 'supervisor' && u.rol !== 'operario') // Supervisor solo elimina operarios
                                            }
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

            {/* Modal para crear/editar usuario */}
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>{editando ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
                        
                        <form onSubmit={handleSubmit}>
                            {!editando && (
                                <>
                                    <div className="form-group">
                                        <label>Usuario:</label>
                                        <input
                                            type="text"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleInputChange}
                                            required
                                            disabled={editando}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Contraseña:</label>
                                        <input
                                            type="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            required={!editando}
                                        />
                                    </div>
                                </>
                            )}

                            <div className="form-group">
                                <label>Nombre Completo:</label>
                                <input
                                    type="text"
                                    name="nombre_completo"
                                    value={formData.nombre_completo}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Email:</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                />
                            </div>

                            {!editando && usuario?.rol === 'root' && (
                                <div className="form-group">
                                    <label>Rol:</label>
                                    <select
                                        name="rol"
                                        value={formData.rol}
                                        onChange={handleInputChange}
                                    >
                                        <option value="operario">Operario</option>
                                        <option value="supervisor">Supervisor</option>
                                    </select>
                                </div>
                            )}

                            {!editando && usuario?.rol === 'supervisor' && (
                                <input type="hidden" name="rol" value="operario" />
                            )}

                            <div className="modal-footer">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        setShowModal(false);
                                        setEditando(null);
                                        setFormData({
                                            username: '',
                                            password: '',
                                            nombre_completo: '',
                                            email: '',
                                            rol: 'operario'
                                        });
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
        </div>
    );
};

export default Usuarios;