import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Ubicacion = sequelize.define('Ubicacion', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    conductor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    viaje_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    latitud: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: false,
    },
    longitud: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: false,
    },
    fecha_registro: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
}, {
    tableName: 'ubicaciones',
    underscored: true,
    timestamps: false,
    indexes: [
        { name: 'idx_ubicaciones_conductor', fields: ['conductor_id'] },
        { name: 'idx_ubicaciones_viaje', fields: ['viaje_id'] },
        { name: 'idx_ubicaciones_fecha', fields: ['fecha_registro'] },
    ],
});

export default Ubicacion;
export { Ubicacion };
