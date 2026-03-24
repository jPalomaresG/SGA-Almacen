# Sistema de Gestión de Almacén (SGA)

## Descripción General

Sistema integral para la gestión de almacenes, diseñado para optimizar el control de inventario, la asignación de labores de picking, el seguimiento de desempeño de operarios y la gestión de pedidos. La aplicación implementa una arquitectura cliente-servidor moderna con backend en Node.js/Express y frontend en React.



Autor: Josué Javier Palomares García

Licencia: Todos los derechos reservados



# Arquitectura



┌─────────────────────────────────────────────────────────┐

│                    FRONTEND (React)                     │

│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │

│  │  Tienda  │ │Dashboard │ │  Stock   │ │  Labores │  │

│  │  Pública │ │Supervisor│ │ Manager  │ │   Admin  │  │

│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │

│         ↓              ↓              ↓              ↓   │

│  ┌─────────────────────────────────────────────────┐   │

│  │           API REST (Axios Interceptors)         │   │

│  └─────────────────────────────────────────────────┘   │

└─────────────────────────────────────────────────────────┘

&#x20;                          ↓ HTTP/HTTPS

┌─────────────────────────────────────────────────────────┐

│                    BACKEND (Node.js)                    │

│  ┌─────────────────────────────────────────────────┐   │

│  │           Middleware (JWT, Roles)               │   │

│  └─────────────────────────────────────────────────┘   │

│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │

│  │   Auth   │ │Productos │ │  Rutas   │ │  Users   │  │

│  │Controller│ │Controller│ │Controller│ │Controller│  │

│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │

│         ↓              ↓              ↓              ↓   │

│  ┌─────────────────────────────────────────────────┐   │

│  │           MySQL Connection Pool                  │   │

│  └─────────────────────────────────────────────────┘   │

└─────────────────────────────────────────────────────────┘

&#x20;                          ↓

┌─────────────────────────────────────────────────────────┐

│                   BASE DE DATOS MySQL                   │

│  ┌─────────────────────────────────────────────────┐   │

│  │  usuarios │ productos │ stock │ rutas │ labores │   │

│  └─────────────────────────────────────────────────┘   │

└─────────────────────────────────────────────────────────┘



# Tecnologías Utilizadas



### Backend

Tecnología	Versión	Propósito

Node.js	16+	Entorno de ejecución

Express.js	4.x	Framework web

MySQL	8.x	Base de datos relacional

mysql2/promise	3.x	Driver MySQL con Promesas

jsonwebtoken	9.x	Autenticación JWT

bcryptjs	2.x	Hashing de contraseñas

dotenv	16.x	Variables de entorno

cors	2.x	Control de CORS



### Frontend

Tecnología	Versión	Propósito

React	18.x	Biblioteca UI

React Router DOM	6.x	Navegación

Axios	1.x	Cliente HTTP

recharts	2.x	Gráficos estadísticos

react-hot-toast	2.x	Notificaciones

CSS3	-	Estilos personalizados



# Estructura del Proyecto



sga-almacen/

│

├── backend/                          # Servidor Node.js

│   ├── src/

│   │   ├── config/

│   │   │   ├── db.js                 # Pool de conexiones MySQL

│   │   │   └── jwt.js                # Configuración de tokens

│   │   │

│   │   ├── controllers/              # Lógica de negocio

│   │   │   ├── authController.js     # Login, logout, verificación

│   │   │   ├── productoController.js # CRUD productos y stock

│   │   │   ├── laborController.js    # Gestión de pedidos

│   │   │   ├── rutaController.js     # Rutas de picking

│   │   │   ├── extraccionController.js # Registro de extracciones

│   │   │   ├── desempenoController.js # Métricas de productividad

│   │   │   ├── alertaController.js   # Sistema de alertas

│   │   │   ├── usuarioController.js  # Gestión de usuarios

│   │   │   └── ubicacionController.js # Ubicaciones físicas

│   │   │

│   │   ├── middleware/

│   │   │   └── auth.js               # Verificación JWT y roles

│   │   │

│   │   ├── routes/                   # Endpoints API

│   │   │   ├── authRoutes.js

│   │   │   ├── productoRoutes.js

│   │   │   ├── laborRoutes.js

│   │   │   ├── rutaRoutes.js

│   │   │   ├── extraccionRoutes.js

│   │   │   ├── desempenoRoutes.js

│   │   │   ├── alertaRoutes.js

│   │   │   ├── usuarioRoutes.js

│   │   │   └── ubicacionRoutes.js

│   │   │

│   │   └── app.js                    # Configuración Express

│   │

│   ├── server.js                     # Punto de entrada

│   ├── .env                          # Variables de entorno

│   └── package.json

│

├── frontend/                         # Cliente React

│   ├── src/

│   │   ├── components/

│   │   │   ├── PrivateRoute.jsx      # Protección de rutas

│   │   │   └── GraficasDesempeno.jsx # Gráficos estadísticos

│   │   │

│   │   ├── context/                  # Estado global

│   │   │   ├── AuthContext.jsx       # Autenticación

│   │   │   └── CarritoContext.jsx    # Carrito de compras

│   │   │

│   │   ├── pages/                    # Vistas principales

│   │   │   ├── Login.jsx             # Pantalla de acceso

│   │   │   ├── Dashboard.jsx         # Panel supervisor

│   │   │   ├── Productos.jsx         # Selección de productos

│   │   │   ├── TiendaPublica.jsx     # Tienda sin login

│   │   │   ├── StockManager.jsx      # Gestión de inventario

│   │   │   ├── Labores.jsx           # Gestión de pedidos

│   │   │   └── Usuarios.jsx          # Gestión de usuarios

│   │   │

│   │   ├── services/

│   │   │   └── api.js                # Configuración Axios

│   │   │

│   │   ├── App.jsx                   # Componente raíz

│   │   ├── main.jsx                  # Punto de entrada

│   │   └── \*.css                     # Estilos

│   │

│   ├── .env                          # Variables frontend

│   └── package.json

│

├── scripts/

│   └── hash-passwords.js             # Migración de contraseñas

│

├── SGA-BBDD.txt                      # Script SQL completo

└── README.md                         # Este archivo



# Base de Datos

Esquema de Datos

El script SGA-BBDD.txt contiene la estructura completa de la base de datos. Incluye:



Tablas Principales

Tabla	Descripción

roles	Definición de roles del sistema

usuarios	Datos de usuarios (root, supervisor, stock\_manager, operario)

productos	Catálogo de productos con código QR

ubicaciones	Ubicaciones físicas (formato PICK-XXX)

stock	Inventario por producto y ubicación

labores	Pedidos o solicitudes de extracción

labor\_productos	Productos asociados a cada labor

rutas	Asignación de labores a operarios

ruta\_detalle	Productos a extraer en cada ruta

desempeno\_diario	Métricas de productividad

alertas	Notificaciones del sistema

configuracion	Parámetros del sistema

logs\_actividad	Auditoría de acciones

Vistas Útiles

vista\_desempeno\_diario - Tabla Excel para supervisor



vista\_rutas\_activas - Seguimiento de rutas en curso



vista\_stock\_bajo - Alertas de inventario crítico



# Datos de Prueba

El script incluye:



4 roles predefinidos



5 usuarios de prueba



5 ubicaciones físicas



6 productos de ejemplo



Stock inicial de 100 unidades por producto



# Instalación y Configuración



Requisitos Previos

Node.js (v16 o superior)



MySQL (v8 o superior)



npm o yarn



1\. Configuración de la Base de Datos

bash

\# Conectar a MySQL

mysql -u root -p



\# Ejecutar el script de creación

source /ruta/al/archivo/SGA-BBDD.txt



\# Verificar instalación

USE sga\_almacen;

SHOW TABLES;

El script creará:



13 tablas estructuradas



3 vistas optimizadas



Datos iniciales de prueba



Índices para rendimiento



2\. Configuración del Backend

bash

\# Acceder al directorio backend

cd backend



\# Instalar dependencias

npm install



\# Configurar variables de entorno

cp .env.example .env

Editar .env:



env

DB\_HOST=localhost

DB\_PORT=3306

DB\_USER=root

DB\_PASSWORD=tu\_contraseña

DB\_NAME=sga\_almacen

JWT\_SECRET=tu\_clave\_secreta\_jwt

PORT=3000

Importante: Cambiar JWT\_SECRET por una clave segura en producción.



bash

\# Iniciar servidor (desarrollo)

npm run dev



\# Iniciar servidor (producción)

npm start

3\. Configuración del Frontend

bash

\# Acceder al directorio frontend

cd ../frontend



\# Instalar dependencias

npm install



\# Configurar variables de entorno

cp .env.example .env

Editar .env:



env

VITE\_API\_URL=http://localhost:3000/api

bash

\# Iniciar aplicación

npm run dev

4\. Migración de Contraseñas (Opcional)

Si tienes contraseñas existentes en texto plano:



bash

cd backend

node ../scripts/hash-passwords.js



# Credenciales de Prueba



Rol	Usuario	Contraseña	Acceso

Root	root	root123	Todos los módulos

Supervisor	supervisor	super123	Dashboard, Labores, Usuarios

Stock Manager	stock	stock123	Gestión de productos y stock

Operario 1	operario1	oper123	Extracciones, rutas asignadas

Operario 2	operario2	oper123	Extracciones, rutas asignadas





# Flujo de Trabajo



1\. Cliente realiza pedido (Tienda Pública)

text

Usuario → Tienda Pública → Añade productos → Completa datos → Realizar pedido

&#x20;        ↓

Se crea LABOR (pendiente) → Stock reservado

2\. Supervisor asigna labor

text

Supervisor → Panel Labores → Selecciona labor → Asigna operario

&#x20;        ↓

Se crea RUTA (pendiente) → Detalle de productos a extraer

3\. Operario ejecuta ruta

text

Operario → Rutas asignadas → Inicia ruta → Escanea productos

&#x20;        ↓

Registra extracciones → Stock actualizado → Progreso actualizado

&#x20;        ↓

Ruta completada → Métricas de desempeño registradas

4\. Supervisor realiza seguimiento

text

Supervisor → Dashboard → Tabla de desempeño por hora

&#x20;        ↓

Gráficas de productividad → Rutas activas → Alertas de stock



# Seguridad



## Medidas Implementadas

Capa	       Medida	Descripción

Autenticación	 JWT	               Tokens firmados, expiración 8h

Contraseñas	 bcryptjs	       Hash con salt (costo 10)

Autorización	 Middleware roles      Validación por rol en cada endpoint

Propiedad	 verificarPropietario  Control de acceso a recursos propios

Transporte	 CORS	               Configuración de orígenes permitidos

Datos	         Variables de entorno  Credenciales no versionadas

Auditoría	 logs\_actividad	       Trazabilidad de acciones críticas



# Jerarquía de Roles



&#x20;                   ┌──────────┐

&#x20;                   │   ROOT   │

&#x20;                   │ Acceso Total │

&#x20;                   └────┬─────┘

&#x20;                        │

&#x20;             ┌──────────┴──────────┐

&#x20;             │                     │

&#x20;        ┌────┴────┐          ┌────┴────┐

&#x20;        │SUPERVISOR│          │STOCK    │

&#x20;        │ Dashboard│          │ MANAGER │

&#x20;        │ Labores  │          │Productos│

&#x20;        │ Usuarios │          │  Stock  │

&#x20;        └────┬────┘          └─────────┘

&#x20;             │

&#x20;        ┌────┴────┐

&#x20;        │OPERARIO │

&#x20;        │Rutas    │

&#x20;        │Extracciones│

&#x20;        └─────────┘



# Módulos Funcionales



Tienda Pública



Visualización de productos con stock disponible



Carrito de compras persistente (localStorage)



Formulario de datos de contacto



Creación de pedidos sin autenticación



Dashboard de Supervisor



Tabla de desempeño por hora (formato Excel)



Gráficas interactivas (líneas, barras, pastel)



Rutas activas con progreso en tiempo real



Alertas de stock bajo y reaprovisionamiento



Gestión de Productos (Stock Manager)



CRUD completo de productos



Control de stock por ubicación



Gestión de ubicaciones físicas (formato PICK-XXX)



Alertas de stock mínimo configurable



Gestión de Usuarios



Creación de supervisores (solo root)



Creación de operarios (supervisor+)



Cambio de contraseña con validación



Desactivación de usuarios (soft delete)



Rutas de Picking



Asignación de labores a operarios



Seguimiento de progreso (porcentaje)



Registro de extracciones con validación de stock



Métricas de tiempo real



# Pruebas

Prueba de Endpoints (ejemplo)

bash

\# Login

curl -X POST http://localhost:3000/api/auth/login \\

&#x20; -H "Content-Type: application/json" \\

&#x20; -d '{"username":"supervisor","password":"super123"}'



\# Obtener productos (con token)

curl -X GET http://localhost:3000/api/productos \\

&#x20; -H "Authorization: Bearer <token>"



\# Crear labor

curl -X POST http://localhost:3000/api/labores \\

&#x20; -H "Authorization: Bearer <token>" \\

&#x20; -H "Content-Type: application/json" \\

&#x20; -d '{"productos":\[{"producto\_id":1,"cantidad":5}],"creado\_por":2}'

Prueba de Componentes React

bash

cd frontend

npm test  # (pendiente implementación de tests)



# Despliegue

Backend (Producción)

bash

\# Instalar PM2 para gestión de procesos

npm install -g pm2



\# Iniciar aplicación

pm2 start server.js --name sga-backend



\# Configurar inicio automático

pm2 save

pm2 startup

Frontend (Producción)

bash

\# Generar build optimizado

npm run build



\# Servir con Nginx (ejemplo)

\# Configurar /etc/nginx/sites-available/sga-frontend

Ejemplo configuración Nginx:



nginx

server {

&#x20;   listen 80;

&#x20;   server\_name tu-dominio.com;

&#x20;   root /var/www/sga-frontend/dist;

&#x20;   index index.html;

&#x20;   

&#x20;   location / {

&#x20;       try\_files $uri $uri/ /index.html;

&#x20;   }

&#x20;   

&#x20;   location /api {

&#x20;       proxy\_pass http://localhost:3000;

&#x20;       proxy\_set\_header Host $host;

&#x20;       proxy\_set\_header X-Real-IP $remote\_addr;

&#x20;   }

}



# Notas de Desarrollo

Variables de Entorno Importantes

Backend (.env):



DB\_\* - Configuración de base de datos



JWT\_SECRET - Clave para firmar tokens (¡CAMBIAR EN PRODUCCIÓN!)



PORT - Puerto del servidor



Frontend (.env):



VITE\_API\_URL - URL de la API backend



# Scripts Útiles

bash

\# Backend

npm run dev      # Desarrollo con nodemon

npm start        # Producción



\# Frontend

npm run dev      # Desarrollo con Vite

npm run build    # Build producción

npm run preview  # Vista previa build

Migración de Contraseñas

bash

\# Si tienes contraseñas en texto plano en producción

node scripts/hash-passwords.js

&#x20;Solución de Problemas

Error: Cannot connect to database

Verificar que MySQL esté corriendo: systemctl status mysql



Comprobar credenciales en .env



Verificar que la base de datos existe: SHOW DATABASES;



Error: JWT\_SECRET not set

Asegurar que existe la variable JWT\_SECRET en .env



Si no existe, añadirla con un valor seguro



Error: Token expired

El token tiene validez de 8 horas



El usuario debe volver a iniciar sesión



Error: CORS policy

Verificar que el frontend apunte a la URL correcta de la API



Revisar configuración de CORS en backend



# Documentación Adicional

Archivos de Referencia

SGA-BBDD.txt - Script SQL completo con estructura y datos iniciales



backend/src/config/jwt.js - Configuración de autenticación



frontend/src/context/AuthContext.jsx - Gestión de estado de autenticación



Diagramas y Esquemas

Modelo de datos relacional completo en SGA-BBDD.txt



Vistas optimizadas para consultas frecuentes



# Licencia

Este proyecto es propiedad de Josué Javier Palomares García.



Todos los derechos reservados. El código fuente y la documentación asociada no pueden ser reproducidos, distribuidos o modificados sin autorización expresa del autor.

