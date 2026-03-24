import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CarritoProvider } from './context/CarritoContext';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Labores from './pages/Labores';
import Productos from './pages/Productos';
import TiendaPublica from './pages/TiendaPublica';
import StockManager from './pages/StockManager';
import Usuarios from './pages/Usuarios';
import './App.css';


const PanelOperario = () => <div>Panel Operario</div>;

function App() {
    return (
        <AuthProvider>
            <CarritoProvider>
                <Router>
                    <div className="App">
                        <Routes>

                            <Route path="/usuarios" element={
                                <PrivateRoute allowedRoles={['root', 'supervisor']}>
                                    <Usuarios />
                                </PrivateRoute>
                            } />
                            {/* ========== RUTAS PÚBLICAS ========== */}
                            <Route path="/tienda" element={<TiendaPublica />} />
                            <Route path="/login" element={<Login />} />

                            {/* ========== RUTAS PROTEGIDAS ========== */}

                            {/* Panel de Stock Manager */}
                            <Route path="/stock" element={
                                <PrivateRoute allowedRoles={['root', 'supervisor', 'stock_manager']}>
                                    <StockManager />
                                </PrivateRoute>
                            } />

                            {/* Dashboard de Supervisor */}
                            <Route path="/dashboard" element={
                                <PrivateRoute allowedRoles={['root', 'supervisor']}>
                                    <Dashboard />
                                </PrivateRoute>
                            } />

                            {/* Gestión de Labores */}
                            <Route path="/labores" element={
                                <PrivateRoute allowedRoles={['root', 'supervisor']}>
                                    <Labores />
                                </PrivateRoute>
                            } />

                            {/* Gestión de Productos (admin) */}
                            <Route path="/productos" element={
                                <PrivateRoute allowedRoles={['root', 'supervisor']}>
                                    <Productos />
                                </PrivateRoute>
                            } />

                            {/* Panel de Operario */}
                            <Route path="/operario" element={
                                <PrivateRoute allowedRoles={['operario']}>
                                    <PanelOperario />
                                </PrivateRoute>
                            } />

                            {/* ========== REDIRECCIONES ========== */}
                            <Route path="/" element={<Navigate to="/tienda" />} />
                            <Route path="*" element={<Navigate to="/tienda" />} />
                        </Routes>
                    </div>
                </Router>
            </CarritoProvider>
        </AuthProvider>
    );
}

export default App;