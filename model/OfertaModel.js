import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Oferta = sequelize.define('Oferta', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    viaje_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    usuario_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    conductor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    precio: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    tipo: {
        type: DataTypes.ENUM('oferta', 'contraoferta'),
        allowNull: false,
        defaultValue: 'oferta',
    },
    numero_ronda: {
        type: DataTypes.TINYINT.UNSIGNED,
        allowNull: false,
        defaultValue: 1,
    },
    estado: {
        type: DataTypes.ENUM('pendiente', 'aceptada', 'rechazada', 'sin_acuerdo', 'expirada'),
        allowNull: false,
        defaultValue: 'pendiente',
    },
    fecha_respuesta: {
        type: DataTypes.DATE,
        allowNull: true,
    },
}, {
    tableName: 'ofertas',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_ofertas_viaje', fields: ['viaje_id'] },
        { name: 'idx_ofertas_conductor', fields: ['conductor_id'] },
        { name: 'idx_ofertas_viaje_conductor', fields: ['viaje_id', 'conductor_id'] },
    ],
});

export default Oferta;
export { Oferta };
