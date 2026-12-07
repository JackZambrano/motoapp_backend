import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const DestinoGuardado = sequelize.define('DestinoGuardado', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    pasajero_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    nombre: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    direccion: {
        type: DataTypes.STRING(255),
        allowNull: false,
    },
    latitud: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: false,
    },
    longitud: {
        type: DataTypes.DECIMAL(10, 7),
        allowNull: false,
    },
}, {
    tableName: 'destinos_guardados',
    underscored: true,
    timestamps: true,
    indexes: [
        { name: 'idx_destinos_pasajero', fields: ['pasajero_id'] },
    ],
});

export default DestinoGuardado;
export { DestinoGuardado };
