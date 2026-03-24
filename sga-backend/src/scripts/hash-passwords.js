/**
 * Script de migración para convertir contraseñas almacenadas en texto plano
 * a hashes seguros utilizando bcrypt.
 * 
 * Este script debe ejecutarse una única vez durante la migración del sistema.
 * Uso: node hash-passwords.js
 */

const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

/**
 * Función principal que realiza la migración de contraseñas.
 * Conecta a la BD, identifica contraseñas sin hashear y las actualiza.
 */
async function hashExistingPasswords() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    // Obtener todos los usuarios
    const [usuarios] = await connection.query('SELECT id, password_hash FROM usuarios');

    for (const usuario of usuarios) {
        // Si la contraseña no parece un hash (no empieza con $2a$ o $2b$)
        if (!usuario.password_hash.startsWith('$2a$') && !usuario.password_hash.startsWith('$2b$')) {
            const hashedPassword = await bcrypt.hash(usuario.password_hash, 10);
            
            await connection.query(
                'UPDATE usuarios SET password_hash = ? WHERE id = ?',
                [hashedPassword, usuario.id]
            );
            
            console.log(`Actualizado usuario ID ${usuario.id}`);
        }
    }

    console.log('✅ Contraseñas actualizadas correctamente');
    await connection.end();
}

hashExistingPasswords().catch(console.error);