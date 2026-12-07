import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Empresa = sequelize.define('Empresa', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    nombre: {
        type: DataTypes.STRING(150),
        allowNull: false,
    },
    identificacion: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
    },
    direccion: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    telefono: {
        type: DataTypes.STRING(30),
        allowNull: true,
    },
    correo: {
        type: DataTypes.STRING(150),
        allowNull: true,
        validate: { isEmail: true },
    },
    logotipo: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    administrador_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
        unique: true,
    },
    estado: {
        type: DataTypes.ENUM('activo', 'suspendido'),
        allowNull: false,
        defaultValue: 'activo',
    },
}, {
    tableName: 'empresas',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_empresas_estado', fields: ['estado'] },
    ],
});

export default Empresa;
export { Empresa };
