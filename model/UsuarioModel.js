import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Usuario = sequelize.define('Usuario', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    nombres: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    apellidos: {
        type: DataTypes.STRING(100),
        allowNull: false,
        defaultValue: '',
    },
    email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
    },
    google_sub: { type: DataTypes.STRING(255), allowNull: true, unique: true },
    version_sesion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    cambio_password_obligatorio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    telefono: {
        type: DataTypes.STRING(30),
        allowNull: false,
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { notEmpty: true },
    },
    rol: {
        type: DataTypes.ENUM('pasajero', 'conductor', 'administrador', 'superadministrador'),
        allowNull: false,
        defaultValue: 'pasajero',
    },
    estado: {
        type: DataTypes.ENUM('activo', 'suspendido'),
        allowNull: false,
        defaultValue: 'activo',
    },
}, {
    tableName: 'usuarios',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_usuarios_rol', fields: ['rol'] },
        { name: 'idx_usuarios_estado', fields: ['estado'] },
    ],
});

export default Usuario;
export { Usuario };
