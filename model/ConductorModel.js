import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Conductor = sequelize.define('Conductor', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    usuario_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
    },
    empresa_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    numero_unidad: {
        type: DataTypes.STRING(20),
        allowNull: true,
    },
    identificacion: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
    },
    licencia: {
        type: DataTypes.STRING(50),
        allowNull: false,
    },
    matricula_vehiculo: {
        type: DataTypes.STRING(30),
        allowNull: false,
    },
    fotografia: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    documentacion: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    placa: {
        type: DataTypes.STRING(15),
        allowNull: false,
    },
    color: {
        type: DataTypes.STRING(30),
        allowNull: false,
    },
    estado_aprobacion: {
        type: DataTypes.ENUM('pendiente', 'aprobado', 'rechazado', 'suspendido'),
        allowNull: false,
        defaultValue: 'pendiente',
    },
    estado_operativo: {
        type: DataTypes.ENUM('disponible', 'ocupado', 'desconectado'),
        allowNull: false,
        defaultValue: 'desconectado',
    },
}, {
    tableName: 'conductores',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_conductores_empresa', fields: ['empresa_id'] },
        { name: 'idx_conductores_estado_operativo', fields: ['estado_operativo'] },
        { name: 'idx_conductores_estado_aprobacion', fields: ['estado_aprobacion'] },
    ],
});

export default Conductor;
export { Conductor };
