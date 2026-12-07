import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Pasajero = sequelize.define('Pasajero', {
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
    fotografia: {
        type: DataTypes.STRING(255),
        allowNull: true,
    },
    foto_datos: { type: DataTypes.BLOB('medium'), allowNull: true },
    foto_tipo: { type: DataTypes.STRING(20), allowNull: true },
    foto_actualizada_en: { type: DataTypes.DATE, allowNull: true },
}, {
    tableName: 'pasajeros',
    defaultScope: { attributes: { exclude: ['foto_datos', 'foto_tipo', 'foto_actualizada_en'] } },
    underscored: true,
    timestamps: true,
});

export default Pasajero;
export { Pasajero };
