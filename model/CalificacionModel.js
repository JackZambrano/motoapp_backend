import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Calificacion = sequelize.define('Calificacion', {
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
    pasajero_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    conductor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    puntuacion: {
        type: DataTypes.TINYINT.UNSIGNED,
        allowNull: false,
        validate: { min: 1, max: 5 },
    },
    comentario: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
}, {
    tableName: 'calificaciones',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
        { name: 'idx_calificaciones_conductor', fields: ['conductor_id'] },
    ],
});

export default Calificacion;
export { Calificacion };
