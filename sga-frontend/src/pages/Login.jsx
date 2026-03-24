import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const navigate = useNavigate();
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(username, password);
        
        if (result.success) {
            console.log('✅ Login exitoso. Usuario:', result.usuario);
            console.log('Rol detectado:', result.usuario.rol);
            
            // Redirigir según el rol
            switch (result.usuario.rol) {
                case 'root':
                case 'supervisor':
                    navigate('/dashboard');
                    break;
                case 'stock_manager':
                    navigate('/stock');
                    break;
                case 'operario':
                    navigate('/operario');
                    break;
                default:
                    console.log('Rol no reconocido, redirigiendo a tienda:', result.usuario.rol);
                    navigate('/tienda');
            }
        } else {
            setError(result.error);
        }
        
        setLoading(false);
    };

    return (
        <div className="login-container">
            <div className="login-box">
                <div className="login-header">
                    <h1>SGA Almacén</h1>
                    <p>Sistema de Gestión de Almacén</p>
                </div>
                
                {error && <div className="error-message">{error}</div>}
                
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Usuario</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            placeholder="Ingresa tu usuario"
                        />
                    </div>
                    
                    <div className="form-group">
                        <label>Contraseña</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="Ingresa tu contraseña"
                        />
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={loading}
                        className="login-button"
                    >
                        {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                    </button>
                </form>
                
                <div className="login-footer">
                    <p>Credenciales de prueba:</p>
                    <p>Supervisor: supervisor / super123</p>
                    <p>Stock Manager: stock / stock123</p>
                    <p>Operario: operario1 / oper123</p>
                </div>
            </div>
        </div>
    );
};

export default Login;