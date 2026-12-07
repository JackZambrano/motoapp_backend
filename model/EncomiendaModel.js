import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Encomienda = sequelize.define('Encomienda', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    viaje_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
    },
    descripcion: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    tipo_objeto: {
        type: DataTypes.STRING(100),
        allowNull: true,
    },
    tamano: {
        type: DataTypes.STRING(50),
        allowNull: true,
    },
    destinatario: {
        type: DataTypes.STRING(150),
        allowNull: true,
    },
    contacto_destinatario: {
        type: DataTypes.STRING(30),
        allowNull: true,
    },
    direccion_entrega: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    observaciones: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    estado_entrega: {
        type: DataTypes.ENUM('pendiente', 'recogida', 'entregada'),
        allowNull: false,
        defaultValue: 'pendiente',
    },
    fecha_recogida: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    fecha_entrega: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    tableName: 'encomiendas',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_encomiendas_estado_entrega', fields: ['estado_entrega'] },
    ],
});

export default Encomienda;
export { Encomienda };
