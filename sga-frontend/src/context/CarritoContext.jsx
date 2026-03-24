import React, { createContext, useState, useContext, useEffect } from 'react';

const CarritoContext = createContext();

export const useCarrito = () => {
    const context = useContext(CarritoContext);
    if (!context) {
        throw new Error('useCarrito debe usarse dentro de CarritoProvider');
    }
    return context;
};

export const CarritoProvider = ({ children }) => {
    const [carrito, setCarrito] = useState([]);
    const [totalItems, setTotalItems] = useState(0);

    // Cargar carrito del localStorage al iniciar
    useEffect(() => {
        const carritoGuardado = localStorage.getItem('carrito');
        if (carritoGuardado) {
            setCarrito(JSON.parse(carritoGuardado));
        }
    }, []);

    // Guardar carrito en localStorage cuando cambie
    useEffect(() => {
        localStorage.setItem('carrito', JSON.stringify(carrito));
        
        // Calcular total de items
        const items = carrito.reduce((sum, item) => sum + item.cantidad, 0);
        setTotalItems(items);
    }, [carrito]);

    const agregarAlCarrito = (producto, cantidad) => {
        setCarrito(prev => {
            const existente = prev.find(item => item.id === producto.id);
            
            if (existente) {
                return prev.map(item =>
                    item.id === producto.id
                        ? { ...item, cantidad: item.cantidad + cantidad }
                        : item
                );
            }
            
            return [...prev, {
                id: producto.id,
                codigo_qr: producto.codigo_qr,
                nombre: producto.nombre,
                cantidad: cantidad,
                ubicacion: producto.ubicacion
            }];
        });
    };

    const eliminarDelCarrito = (productoId) => {
        setCarrito(prev => prev.filter(item => item.id !== productoId));
    };

    const actualizarCantidad = (productoId, nuevaCantidad) => {
        if (nuevaCantidad <= 0) {
            eliminarDelCarrito(productoId);
            return;
        }
        
        setCarrito(prev =>
            prev.map(item =>
                item.id === productoId
                    ? { ...item, cantidad: nuevaCantidad }
                    : item
            )
        );
    };

    const vaciarCarrito = () => {
        setCarrito([]);
    };

    const value = {
        carrito,
        totalItems,
        agregarAlCarrito,
        eliminarDelCarrito,
        actualizarCantidad,
        vaciarCarrito
    };

    return (
        <CarritoContext.Provider value={value}>
            {children}
        </CarritoContext.Provider>
    );
};