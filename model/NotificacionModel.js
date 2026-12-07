import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';

const Notificacion = sequelize.define('Notificacion', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    usuario_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    titulo: {
        type: DataTypes.STRING(150),
        allowNull: false,
    },
    mensaje: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    tipo: {
        type: DataTypes.STRING(50),
        allowNull: true,
    },
    leida: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },
}, {
    tableName: 'notificaciones',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
        { name: 'idx_notificaciones_usuario', fields: ['usuario_id'] },
        { name: 'idx_notificaciones_leida', fields: ['leida'] },
    ],
});

export default Notificacion;
export { Notificacion };
