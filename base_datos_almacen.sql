-- =====================================================
-- SGA - SISTEMA DE GESTIÓN DE ALMACÉN
-- Base de datos completa para DAM/DAW/ASIX
-- =====================================================

-- Crear la base de datos
DROP DATABASE IF EXISTS sga_almacen;
CREATE DATABASE IF NOT EXISTS sga_almacen 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE sga_almacen;

-- =====================================================
-- 1. TABLAS PRINCIPALES
-- =====================================================

-- Tabla de roles
CREATE TABLE roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nombre VARCHAR(20) UNIQUE NOT NULL,
    descripcion VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Tabla de usuarios
CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE,
    nombre_completo VARCHAR(100) NOT NULL,
    rol_id INT NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    ultimo_acceso TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (rol_id) REFERENCES roles(id),
    INDEX idx_username (username),
    INDEX idx_rol (rol_id)
) ENGINE=InnoDB;

-- Tabla de productos
CREATE TABLE productos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo_qr VARCHAR(100) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    peso_kg DECIMAL(10,2),
    volumen_m3 DECIMAL(10,2),
    imagen_url VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_codigo_qr (codigo_qr),
    INDEX idx_nombre (nombre)
) ENGINE=InnoDB;

-- Tabla de ubicaciones (Pick-in)
CREATE TABLE ubicaciones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    zona VARCHAR(50),
    pasillo VARCHAR(20),
    estante VARCHAR(20),
    nivel INT,
    descripcion VARCHAR(200),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_codigo (codigo),
    INDEX idx_zona (zona)
) ENGINE=InnoDB;

-- Tabla de stock (inventario actual)
CREATE TABLE stock (
    id INT PRIMARY KEY AUTO_INCREMENT,
    producto_id INT NOT NULL,
    ubicacion_id INT NOT NULL,
    cantidad INT NOT NULL DEFAULT 0,
    stock_minimo INT DEFAULT 5,
    stock_maximo INT DEFAULT 100,
    lote VARCHAR(50),
    fecha_caducidad DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
    UNIQUE KEY unique_producto_ubicacion (producto_id, ubicacion_id),
    INDEX idx_producto (producto_id),
    INDEX idx_ubicacion (ubicacion_id)
) ENGINE=InnoDB;

-- =====================================================
-- 2. TABLAS DE LABORES Y OPERACIONES
-- =====================================================

-- Tabla de labores (pedidos de clientes)
CREATE TABLE labores (
    id INT PRIMARY KEY AUTO_INCREMENT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_completado TIMESTAMP NULL,
    estado ENUM('pendiente', 'completada') DEFAULT 'pendiente',
    creado_por INT,
    FOREIGN KEY (creado_por) REFERENCES usuarios(id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_creacion)
) ENGINE=InnoDB;

-- Tabla de productos por labor
CREATE TABLE labor_productos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    labor_id INT NOT NULL,
    producto_id INT NOT NULL,
    cantidad_requerida INT NOT NULL,
    FOREIGN KEY (labor_id) REFERENCES labores(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    INDEX idx_labor (labor_id),
    INDEX idx_producto (producto_id)
) ENGINE=InnoDB;

-- Tabla de rutas (asignación a operarios)
CREATE TABLE rutas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    labor_id INT,
    operario_id INT NOT NULL,
    supervisor_id INT,
    fecha_asignacion DATE NOT NULL,
    hora_inicio TIMESTAMP NULL,
    hora_fin TIMESTAMP NULL,
    tiempo_estimado INT,
    tiempo_real INT,
    estado ENUM('pendiente', 'en_curso', 'completada', 'cancelada') DEFAULT 'pendiente',
    porcentaje_completado DECIMAL(5,2) DEFAULT 0,
    prioridad ENUM('baja', 'normal', 'alta', 'urgente') DEFAULT 'normal',
    notas TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (labor_id) REFERENCES labores(id),
    FOREIGN KEY (operario_id) REFERENCES usuarios(id),
    FOREIGN KEY (supervisor_id) REFERENCES usuarios(id),
    INDEX idx_operario (operario_id),
    INDEX idx_estado (estado),
    INDEX idx_fecha (fecha_asignacion)
) ENGINE=InnoDB;

-- Tabla de detalle de rutas (productos a extraer)
CREATE TABLE ruta_detalle (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ruta_id INT NOT NULL,
    producto_id INT NOT NULL,
    cantidad_requerida INT NOT NULL,
    cantidad_extraida INT DEFAULT 0,
    ubicacion_origen_id INT NOT NULL,
    estado ENUM('pendiente', 'parcial', 'completada') DEFAULT 'pendiente',
    hora_extraccion TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (ruta_id) REFERENCES rutas(id) ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    FOREIGN KEY (ubicacion_origen_id) REFERENCES ubicaciones(id),
    INDEX idx_ruta (ruta_id),
    INDEX idx_producto (producto_id)
) ENGINE=InnoDB;

-- =====================================================
-- 3. TABLAS DE MÉTRICAS Y SEGUIMIENTO
-- =====================================================

-- Tabla de desempeño diario
CREATE TABLE desempeno_diario (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    extracciones_realizadas INT DEFAULT 0,
    tiempo_activo INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    UNIQUE KEY unique_usuario_fecha_hora (usuario_id, fecha, hora),
    INDEX idx_fecha (fecha),
    INDEX idx_usuario (usuario_id)
) ENGINE=InnoDB;

-- Tabla de alertas
CREATE TABLE alertas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    tipo ENUM('reaprovisionamiento', 'mensaje', 'alerta_stock', 'incidencia') NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    descripcion TEXT,
    usuario_origen_id INT,
    usuario_destino_id INT,
    producto_id INT,
    leida BOOLEAN DEFAULT FALSE,
    fecha_lectura TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_origen_id) REFERENCES usuarios(id),
    FOREIGN KEY (usuario_destino_id) REFERENCES usuarios(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id),
    INDEX idx_destino (usuario_destino_id, leida),
    INDEX idx_tipo (tipo)
) ENGINE=InnoDB;

-- =====================================================
-- 4. TABLAS AUXILIARES
-- =====================================================

-- Tabla de configuración del sistema
CREATE TABLE configuracion (
    id INT PRIMARY KEY AUTO_INCREMENT,
    clave VARCHAR(50) UNIQUE NOT NULL,
    valor TEXT,
    descripcion VARCHAR(200),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Tabla de logs de actividad
CREATE TABLE logs_actividad (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT,
    accion VARCHAR(100) NOT NULL,
    tabla_afectada VARCHAR(50),
    registro_id INT,
    ip_direccion VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX idx_usuario (usuario_id),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- =====================================================
-- 5. VISTAS ÚTILES
-- =====================================================

-- Vista para desempeño diario (tabla Excel del supervisor)
CREATE VIEW vista_desempeno_diario AS
SELECT 
    u.nombre_completo AS operario,
    d.fecha,
    d.hora,
    d.extracciones_realizadas,
    d.tiempo_activo
FROM desempeno_diario d
JOIN usuarios u ON d.usuario_id = u.id
WHERE u.rol_id = 3
ORDER BY d.fecha, d.hora, u.nombre_completo;

-- Vista para rutas activas
CREATE VIEW vista_rutas_activas AS
SELECT 
    r.id,
    r.labor_id,
    u_operario.nombre_completo AS operario,
    u_supervisor.nombre_completo AS supervisor,
    r.fecha_asignacion,
    r.estado,
    r.porcentaje_completado,
    r.tiempo_estimado,
    TIMESTAMPDIFF(MINUTE, r.hora_inicio, NOW()) AS tiempo_transcurrido,
    COUNT(rd.id) AS total_productos,
    SUM(rd.cantidad_requerida) AS unidades_totales,
    SUM(rd.cantidad_extraida) AS unidades_extraidas
FROM rutas r
JOIN usuarios u_operario ON r.operario_id = u_operario.id
LEFT JOIN usuarios u_supervisor ON r.supervisor_id = u_supervisor.id
LEFT JOIN ruta_detalle rd ON r.id = rd.ruta_id
WHERE r.estado IN ('pendiente', 'en_curso')
GROUP BY r.id;

-- Vista para stock bajo mínimo
CREATE VIEW vista_stock_bajo AS
SELECT 
    p.codigo_qr,
    p.nombre AS producto,
    u.codigo AS ubicacion,
    s.cantidad,
    s.stock_minimo,
    (s.stock_minimo - s.cantidad) AS deficit
FROM stock s
JOIN productos p ON s.producto_id = p.id
JOIN ubicaciones u ON s.ubicacion_id = u.id
WHERE s.cantidad <= s.stock_minimo;

-- =====================================================
-- 6. DATOS INICIALES
-- =====================================================

-- Insertar roles
INSERT INTO roles (nombre, descripcion) VALUES
('root', 'Superusuario con acceso total'),
('supervisor', 'Gestión de operarios y métricas'),
('operario', 'Trabajador de almacén con funciones básicas'),
('stock_manager', 'Gestor de inventario y productos');

-- Insertar usuarios por defecto (contraseñas en texto plano)
INSERT INTO usuarios (username, password_hash, nombre_completo, email, rol_id) VALUES
('root', 'root123', 'Administrador Root', 'root@sga.com', 1),
('supervisor', 'super123', 'Supervisor Principal', 'supervisor@sga.com', 2),
('stock', 'stock123', 'Gestor de Stock', 'stock@sga.com', 4),
('operario1', 'oper123', 'Juan Pérez', 'juan@almacen.com', 3),
('operario2', 'oper123', 'María García', 'maria@almacen.com', 3);

-- Insertar ubicaciones
INSERT INTO ubicaciones (codigo, zona, pasillo, estante, nivel, descripcion) VALUES
('PICK-001', 'Picking', 'A', '01', 1, 'Zona de picking principal'),
('PICK-002', 'Picking', 'A', '01', 2, 'Zona de picking secundaria'),
('PICK-003', 'Picking', 'B', '01', 1, 'Zona de picking tres'),
('ALMACEN-A01', 'Almacén Norte', 'A', '01', 1, 'Estantería A1 - Productos pesados'),
('ALMACEN-A02', 'Almacén Norte', 'A', '02', 2, 'Estantería A2 - Productos ligeros');

-- Insertar productos
INSERT INTO productos (codigo_qr, nombre, descripcion, activo) VALUES
('0001', 'Caja Tornillos 5mm', 'Caja con 100 unidades de tornillos 5mm', 1),
('0002', 'Martillo Industrial', 'Martillo de acero forjado con mango de goma', 1),
('0003', 'Taladro Percutor', 'Taladro percutor 800W con maletín', 1),
('0004', 'Destornillador Plano', 'Destornillador plano 6mm', 1),
('0005', 'Destornillador Estrella', 'Destornillador Phillips #2', 1),
('0006', 'Llave Inglesa', 'Llave ajustable 250mm', 1);

-- Insertar stock inicial (100 unidades cada producto en PICK-001)
INSERT INTO stock (producto_id, ubicacion_id, cantidad, stock_minimo) VALUES
(1, 1, 100, 10),
(2, 1, 100, 10),
(3, 1, 100, 10),
(4, 1, 100, 10),
(5, 1, 100, 10),
(6, 1, 100, 10);

-- Insertar configuración inicial
INSERT INTO configuracion (clave, valor, descripcion) VALUES
('session_timeout', '30', 'Tiempo de sesión en minutos'),
('jornada_laboral_inicio', '08:00', 'Hora de inicio de jornada'),
('jornada_laboral_fin', '17:00', 'Hora de fin de jornada'),
('empresa_nombre', 'SGA Almacén', 'Nombre de la empresa');

-- =====================================================
-- 7. ÍNDICES ADICIONALES
-- =====================================================

CREATE INDEX idx_busqueda_productos ON productos(codigo_qr, nombre);
CREATE INDEX idx_busqueda_usuarios ON usuarios(username, activo);
CREATE INDEX idx_alertas_no_leidas ON alertas(usuario_destino_id, leida, created_at);
CREATE INDEX idx_desempeno_fecha ON desempeno_diario(fecha, usuario_id);

-- =====================================================
-- 8. VERIFICACIÓN FINAL
-- =====================================================

SELECT '✅ BASE DE DATOS CREADA CORRECTAMENTE' AS mensaje;
SELECT CONCAT('📊 Total tablas: ', COUNT(*)) FROM information_schema.tables 
WHERE table_schema = 'sga_almacen' AND table_type = 'BASE TABLE';

SELECT CONCAT('👥 Total usuarios: ', COUNT(*)) FROM usuarios;
SELECT CONCAT('📦 Total productos: ', COUNT(*)) FROM productos;
SELECT CONCAT('📍 Total ubicaciones: ', COUNT(*)) FROM ubicaciones;

SELECT '🔑 CREDENCIALES DE PRUEBA:' AS '';
SELECT 'root / root123' AS root;
SELECT 'supervisor / super123' AS supervisor;
SELECT 'stock / stock123' AS stock_manager;
SELECT 'operario1 / oper123' AS operario;
SELECT 'operario2 / oper123' AS operario;