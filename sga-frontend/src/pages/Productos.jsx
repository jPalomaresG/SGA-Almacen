import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCarrito } from '../context/CarritoContext';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import './Productos.css';

const Productos = () => {
    const { usuario } = useAuth();
    const { carrito, agregarAlCarrito, totalItems } = useCarrito();
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showCarrito, setShowCarrito] = useState(false);
    const [creandoLabor, setCreandoLabor] = useState(false);

    useEffect(() => {
        cargarProductos();
    }, []);

    const cargarProductos = async () => {
        try {
            const response = await api.get('/productos');
            setProductos(response.data);
        } catch (error) {
            console.error('Error cargando productos:', error);
            toast.error('Error al cargar productos');
        } finally {
            setLoading(false);
        }
    };

    const handleAgregar = (producto) => {
        agregarAlCarrito(producto, 1);
        toast.success(`${producto.nombre} añadido al carrito`, {
            icon: '🛒',
            duration: 2000
        });
    };

    const crearLabor = async () => {
        if (carrito.length === 0) {
            toast.error('El carrito está vacío');
            return;
        }

        setCreandoLabor(true);
        try {
            const productosLabor = carrito.map(item => ({
                producto_id: item.id,
                cantidad: item.cantidad
            }));

            await api.post('/labores', {
                productos: productosLabor,
                creado_por: usuario.id
            });

            toast.success('Labor creada correctamente', {
                icon: '✅',
                duration: 3000
            });
            
            // Vaciar carrito
            localStorage.removeItem('carrito');
            window.location.reload();
            
        } catch (error) {
            console.error('Error creando labor:', error);
            toast.error('Error al crear la labor');
        } finally {
            setCreandoLabor(false);
        }
    };

    const productosFiltrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.codigo_qr.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return <div className="loading">Cargando productos...</div>;
    }

    return (
        <div className="productos-container">
            <Toaster position="top-right" />
            
            <header className="productos-header">
                <div className="header-title">
                    <h1>Gestión de Productos</h1>
                    <p>Selecciona productos para crear una nueva labor</p>
                </div>
                <div className="header-actions">
                    <button 
                        onClick={() => setShowCarrito(!showCarrito)}
                        className="btn-carrito"
                    >
                        🛒 Carrito ({totalItems})
                    </button>
                    <button 
                        onClick={() => window.location.href = '/labores'}
                        className="btn-labores"
                    >
                        Ver Labores
                    </button>
                </div>
            </header>

            <div className="buscador">
                <input
                    type="text"
                    placeholder="Buscar producto por nombre o código QR..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="productos-layout">
                <div className="productos-grid">
                    {productosFiltrados.length === 0 ? (
                        <p className="no-data">No hay productos que coincidan</p>
                    ) : (
                        productosFiltrados.map(producto => (
                            <div key={producto.id} className="producto-card">
                                <div className="producto-header">
                                    <span className="producto-qr">{producto.codigo_qr}</span>
                                    <span className="producto-stock">Stock: {producto.cantidad}</span>
                                </div>
                                <h3>{producto.nombre}</h3>
                                <p className="producto-descripcion">{producto.descripcion}</p>
                                <p className="producto-ubicacion">📍 {producto.ubicacion}</p>
                                <button 
                                    onClick={() => handleAgregar(producto)}
                                    className="btn-agregar-carrito"
                                    disabled={producto.cantidad <= 0}
                                >
                                    {producto.cantidad > 0 ? 'Añadir al carrito' : 'Sin stock'}
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {showCarrito && (
                    <div className="carrito-lateral">
                        <div className="carrito-header">
                            <h2>Carrito de compras</h2>
                            <button onClick={() => setShowCarrito(false)} className="btn-cerrar">×</button>
                        </div>
                        
                        <div className="carrito-items">
                            {carrito.length === 0 ? (
                                <p className="carrito-vacio">El carrito está vacío</p>
                            ) : (
                                <>
                                    {carrito.map(item => (
                                        <div key={item.id} className="carrito-item">
                                            <div className="item-info">
                                                <h4>{item.nombre}</h4>
                                                <p>Cantidad: {item.cantidad}</p>
                                                <p className="item-ubicacion">{item.ubicacion}</p>
                                            </div>
                                            <button 
                                                onClick={() => {
                                                    if (window.confirm(`¿Eliminar ${item.nombre} del carrito?`)) {
                                                        const nuevosItems = carrito.filter(i => i.id !== item.id);
                                                        localStorage.setItem('carrito', JSON.stringify(nuevosItems));
                                                        window.location.reload();
                                                    }
                                                }}
                                                className="btn-eliminar-item"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                    
                                    <div className="carrito-total">
                                        <p>Total productos: {totalItems}</p>
                                    </div>
                                    
                                    <button 
                                        onClick={crearLabor}
                                        className="btn-crear-labor"
                                        disabled={creandoLabor}
                                    >
                                        {creandoLabor ? 'Creando...' : 'Crear Labor'}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Productos;