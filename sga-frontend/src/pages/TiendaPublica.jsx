import React, { useState, useEffect } from 'react';
import { useCarrito } from '../context/CarritoContext';
import api from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import './TiendaPublica.css';

const TiendaPublica = () => {
    const { carrito, agregarAlCarrito, totalItems, vaciarCarrito } = useCarrito();
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showCarrito, setShowCarrito] = useState(false);
    const [creandoPedido, setCreandoPedido] = useState(false);
    const [clienteInfo, setClienteInfo] = useState({
        nombre: '',
        email: '',
        telefono: ''
    });
    const [showCheckout, setShowCheckout] = useState(false);

    useEffect(() => {
        cargarProductos();
    }, []);

    const cargarProductos = async () => {
        try {
            console.log('🔄 Cargando productos desde:', api.defaults.baseURL + '/productos/publicos');
            
            const response = await api.get('/productos/publicos');
            
            console.log('📦 Productos recibidos:', response.data);
            setProductos(response.data);
        } catch (error) {
            console.error('❌ Error cargando productos:', error);
            toast.error('Error al cargar productos');
        } finally {
            setLoading(false);
        }
    };

    const handleAgregar = (producto) => {
        agregarAlCarrito({
            id: producto.id,
            codigo_qr: producto.codigo_qr,
            nombre: producto.nombre,
            stock_disponible: parseInt(producto.cantidad_total)
        }, 1);
        
        toast.success(`✅ ${producto.nombre} añadido al carrito`, {
            duration: 2000,
            position: 'bottom-right'
        });
    };

const handleRealizarPedido = async () => {
    if (carrito.length === 0) {
        toast.error('El carrito está vacío');
        return;
    }

    if (!clienteInfo.nombre || !clienteInfo.email) {
        toast.error('Por favor completa tus datos');
        return;
    }

    setCreandoPedido(true);
    try {
        const productosPedido = carrito.map(item => ({
            producto_id: item.id,
            cantidad: item.cantidad
        }));

        await api.post('/labores', {
            productos: productosPedido,
            creado_por: null
        });

        toast.success('🎉 ¡Pedido realizado correctamente!', {
            duration: 5000,
            icon: '📦'
        });
        
        vaciarCarrito();
        setShowCarrito(false);
        setShowCheckout(false);
        setClienteInfo({ nombre: '', email: '', telefono: '' });
        
        // 🔄 RECARGAR PRODUCTOS PARA ACTUALIZAR STOCK
        await cargarProductos();
        
    } catch (error) {
        console.error('Error creando pedido:', error);
        toast.error('Error al realizar el pedido');
    } finally {
        setCreandoPedido(false);
    }
};

    const productosFiltrados = productos.filter(p =>
        p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (loading) {
        return (
            <div className="tienda-loading">
                <div className="spinner"></div>
                <p>Cargando productos...</p>
            </div>
        );
    }

    return (
        <div className="tienda-container">
            <Toaster position="bottom-right" />
            
            {/* Header */}
            <header className="tienda-header">
                <div className="tienda-logo">
                    <h1>🛍️ Mi Almacén SGA</h1>
                    <p>Tu tienda de confianza</p>
                </div>
                <div className="tienda-actions">
                    <button 
                        onClick={() => setShowCarrito(!showCarrito)}
                        className="tienda-carrito-btn"
                    >
                        🛒 Carrito
                        {totalItems > 0 && (
                            <span className="carrito-badge">{totalItems}</span>
                        )}
                    </button>
                </div>
            </header>

            {/* Banner */}
            <div className="tienda-banner">
                <div className="banner-content">
                    <h2>Bienvenido a nuestra tienda</h2>
                    <p>Los mejores productos al mejor precio</p>
                </div>
            </div>

            {/* Buscador */}
            <div className="tienda-buscador">
                <input
                    type="text"
                    placeholder="🔍 Buscar productos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Grid de productos */}
            <div className="productos-grid-publico">
                {productosFiltrados.length === 0 ? (
                    <div className="no-resultados">
                        <p>No se encontraron productos</p>
                    </div>
                ) : (
                    productosFiltrados.map(producto => (
                        <div key={producto.id} className="producto-card-publico">
                            <div className="producto-imagen">
                                {producto.imagen_url ? (
                                    <img src={producto.imagen_url} alt={producto.nombre} />
                                ) : (
                                    <div className="imagen-placeholder">📦</div>
                                )}
                            </div>
                            <div className="producto-info">
                                <h3>{producto.nombre}</h3>
                                <p className="producto-descripcion">{producto.descripcion}</p>
                                <div className="producto-footer">
                                    <span className="producto-stock">
                                        {parseInt(producto.cantidad_total) > 0 
                                            ? `✅ ${producto.cantidad_total} disponibles` 
                                            : '❌ Agotado'}
                                    </span>
                                    <button 
                                        onClick={() => handleAgregar(producto)}
                                        className="btn-comprar"
                                        disabled={parseInt(producto.cantidad_total) <= 0}
                                    >
                                        {parseInt(producto.cantidad_total) > 0 ? 'Añadir' : 'Sin stock'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Carrito flotante */}
            {showCarrito && (
                <div className="carrito-flotante">
                    <div className="carrito-header">
                        <h3>Tu Carrito</h3>
                        <button onClick={() => setShowCarrito(false)} className="cerrar-carrito">×</button>
                    </div>
                    
                    <div className="carrito-items">
                        {carrito.length === 0 ? (
                            <p className="carrito-vacio">El carrito está vacío</p>
                        ) : (
                            <>
                                {carrito.map(item => (
                                    <div key={item.id} className="carrito-item-publico">
                                        <div className="item-info">
                                            <h4>{item.nombre}</h4>
                                            <p>Cantidad: {item.cantidad}</p>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                const nuevosItems = carrito.filter(i => i.id !== item.id);
                                                localStorage.setItem('carrito', JSON.stringify(nuevosItems));
                                                window.location.reload();
                                            }}
                                            className="eliminar-item"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                                
                                {!showCheckout ? (
                                    <button 
                                        onClick={() => setShowCheckout(true)}
                                        className="btn-checkout"
                                    >
                                        Continuar compra
                                    </button>
                                ) : (
                                    <div className="checkout-form">
                                        <h4>Datos de contacto</h4>
                                        <input
                                            type="text"
                                            placeholder="Nombre completo *"
                                            value={clienteInfo.nombre}
                                            onChange={(e) => setClienteInfo({...clienteInfo, nombre: e.target.value})}
                                        />
                                        <input
                                            type="email"
                                            placeholder="Email *"
                                            value={clienteInfo.email}
                                            onChange={(e) => setClienteInfo({...clienteInfo, email: e.target.value})}
                                        />
                                        <input
                                            type="tel"
                                            placeholder="Teléfono"
                                            value={clienteInfo.telefono}
                                            onChange={(e) => setClienteInfo({...clienteInfo, telefono: e.target.value})}
                                        />
                                        <button 
                                            onClick={handleRealizarPedido}
                                            className="btn-realizar-pedido"
                                            disabled={creandoPedido}
                                        >
                                            {creandoPedido ? 'Procesando...' : 'Realizar pedido'}
                                        </button>
                                        <button 
                                            onClick={() => setShowCheckout(false)}
                                            className="btn-volver"
                                        >
                                            Volver al carrito
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Footer */}
            <footer className="tienda-footer">
                <p>© 2026 Mi Almacén SGA - Todos los derechos reservados</p>
            </footer>
        </div>
    );
};

export default TiendaPublica;