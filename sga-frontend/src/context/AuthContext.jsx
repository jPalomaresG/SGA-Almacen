import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe usarse dentro de AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [usuario, setUsuario] = useState(null);
    const [loading, setLoading] = useState(true);
    const [token, setToken] = useState(localStorage.getItem('token'));

    useEffect(() => {
        if (token) {
            verificarToken();
        } else {
            setLoading(false);
        }
    }, [token]);

    const verificarToken = async () => {
        try {
            console.log('🔄 Verificando token...');
            const response = await api.get('/auth/verificar');
            console.log('✅ Token válido. Usuario:', response.data.usuario);
            setUsuario(response.data.usuario);
        } catch (error) {
            console.error('❌ Token inválido:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            setToken(null);
            setUsuario(null);
        } finally {
            setLoading(false);
        }
    };

    const login = async (username, password) => {
        try {
            console.log('🔄 Intentando login con:', username);
            const response = await api.post('/auth/login', { username, password });
            const { token, usuario } = response.data;
            
            console.log('✅ Login exitoso. Usuario:', usuario);
            
            localStorage.setItem('token', token);
            localStorage.setItem('usuario', JSON.stringify(usuario));
            
            setToken(token);
            setUsuario(usuario);
            
            return { success: true, usuario };
        } catch (error) {
            console.error('❌ Error en login:', error);
            return { 
                success: false, 
                error: error.response?.data?.error || 'Error al iniciar sesión' 
            };
        }
    };

    const logout = async () => {
        try {
            console.log('🔄 Cerrando sesión...');
            await api.post('/auth/logout');
        } catch (error) {
            console.error('Error en logout:', error);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            setToken(null);
            setUsuario(null);
            console.log('✅ Sesión cerrada');
        }
    };

    const value = {
        usuario,
        loading,
        login,
        logout,
        isAuthenticated: !!usuario,
        isRoot: usuario?.rol === 'root',
        isSupervisor: usuario?.rol === 'supervisor',
        isStockManager: usuario?.rol === 'stock_manager',
        isOperario: usuario?.rol === 'operario'
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;