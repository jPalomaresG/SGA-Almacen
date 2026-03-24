import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, allowedRoles = [] }) => {
    const { isAuthenticated, usuario, loading } = useAuth();

    // LOGS PARA DEPURAR
    console.log('='.repeat(50));
    console.log('🔐 PRIVATE ROUTE');
    console.log('Usuario:', usuario);
    console.log('Rol del usuario:', usuario?.rol);
    console.log('Roles permitidos:', allowedRoles);
    console.log('¿Coincide?', allowedRoles.includes(usuario?.rol));
    console.log('='.repeat(50));

    if (loading) {
        return <div className="loading">Cargando...</div>;
    }

    if (!isAuthenticated) {
        console.log('❌ No autenticado -> login');
        return <Navigate to="/login" />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(usuario?.rol)) {
        console.log('❌ Acceso denegado - Redirigiendo a /tienda');
        return <Navigate to="/tienda" />;
    }

    console.log('✅ Acceso permitido');
    return children;
};

export default PrivateRoute;